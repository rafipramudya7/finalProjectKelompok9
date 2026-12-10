import { Saham } from '@prisma/client';
import yahooFinance from 'yahoo-finance2';
import { prisma } from '../lib/prisma';
import { AppError } from '../middlewares/errorHandler';

const CACHE_TTL_MS = 2 * 60 * 1000;

export interface SahamPrice {
  hargaTerakhir: number;
  perubahanHarian: number;
  persenPerubahan: number;
}

export interface YahooQuoteData extends SahamPrice {
  nama: string;
}

export interface HistoriPoint {
  tanggal: string;
  open: number;
  high: number;
  low: number;
  close: number;
  harga: number;
}

export function normalizeKode(kode: string): string {
  const normalized = kode.trim().toUpperCase();
  const baseCode = normalized.endsWith('.JK') ? normalized.slice(0, -3) : normalized;

  if (!/^[A-Z0-9]{1,10}$/.test(baseCode)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Kode saham harus berupa kode IDX yang valid');
  }

  return `${baseCode}.JK`;
}

export async function fetchYahooPrice(kode: string): Promise<YahooQuoteData | null> {
  const quote = await yahooFinance.quote(kode);
  const hargaTerakhir = quote.regularMarketPrice;

  if (
    typeof hargaTerakhir !== 'number' ||
    !Number.isFinite(hargaTerakhir) ||
    hargaTerakhir <= 0
  ) {
    return null;
  }

  const previousClose = quote.regularMarketPreviousClose;
  const perubahanHarian =
    quote.regularMarketChange ??
    (typeof previousClose === 'number' ? hargaTerakhir - previousClose : 0);
  const persenPerubahan =
    quote.regularMarketChangePercent ??
    (typeof previousClose === 'number' && previousClose !== 0
      ? (perubahanHarian / previousClose) * 100
      : 0);

  return {
    nama: quote.shortName || quote.longName || kode,
    hargaTerakhir,
    perubahanHarian,
    persenPerubahan,
  };
}

export async function syncSahamPrices(force: boolean) {
  const stocks = await prisma.saham.findMany({ orderBy: { kode: 'asc' } });
  const items: Array<Saham & { source: 'yahoo-finance' | 'database-cache' }> = [];
  let syncedCount = 0;
  let skippedCachedCount = 0;
  let fallbackCount = 0;

  for (const stock of stocks) {
    const cacheIsFresh = Date.now() - stock.terakhirSync.getTime() < CACHE_TTL_MS;
    if (!force && cacheIsFresh) {
      skippedCachedCount += 1;
      items.push({ ...stock, source: 'database-cache' });
      continue;
    }

    let quote: YahooQuoteData | null;
    try {
      quote = await fetchYahooPrice(stock.kode);
    } catch (error) {
      console.warn(`Gagal sync ${stock.kode}; memakai cache database.`, error);
      fallbackCount += 1;
      items.push({ ...stock, source: 'database-cache' });
      continue;
    }

    if (!quote) {
      fallbackCount += 1;
      items.push({ ...stock, source: 'database-cache' });
      continue;
    }

    const updated = await prisma.saham.update({
      where: { id: stock.id },
      data: { ...quote, terakhirSync: new Date() },
    });
    syncedCount += 1;
    items.push({ ...updated, source: 'yahoo-finance' });
  }

  return { syncedCount, skippedCachedCount, fallbackCount, items };
}

function buildFallbackPoints(stock: Saham): HistoriPoint[] {
  const dates: Date[] = [];
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  while (dates.length < 20) {
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) {
      dates.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  dates.reverse();

  const latestPrice = stock.hargaTerakhir;
  const startingPrice = Math.max(1, latestPrice - stock.perubahanHarian);
  const points: HistoriPoint[] = [];

  dates.forEach((date, index) => {
    const progress = index / (dates.length - 1);
    const variation =
      Math.sin(Math.PI * progress) * Math.sin(index * 1.7) * latestPrice * 0.003;
    const close =
      index === dates.length - 1
        ? latestPrice
        : Math.max(1, startingPrice + (latestPrice - startingPrice) * progress + variation);
    const open = index === 0 ? close : points[index - 1].close;
    const high = Math.max(open, close) * 1.005;
    const low = Math.min(open, close) * 0.995;

    points.push({
      tanggal: date.toISOString().slice(0, 10),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      harga: Number(close.toFixed(2)),
    });
  });

  return points;
}

export async function getSahamHistory(kode: string) {
  const stock = await prisma.saham.findUnique({ where: { kode } });
  if (!stock) {
    throw new AppError(404, 'NOT_FOUND', `Saham ${kode} tidak ditemukan`);
  }

  let points: HistoriPoint[] = [];
  try {
    const period1 = new Date();
    period1.setMonth(period1.getMonth() - 1);
    const chart = await yahooFinance.chart(kode, {
      period1,
      interval: '1d',
      return: 'array',
    });

    points = chart.quotes.flatMap((quote) => {
      if (
        !(quote.date instanceof Date) ||
        !Number.isFinite(quote.date.getTime()) ||
        typeof quote.close !== 'number' ||
        !Number.isFinite(quote.close)
      ) {
        return [];
      }

      const close = quote.close;
      const open = typeof quote.open === 'number' ? quote.open : close;
      const high = typeof quote.high === 'number' ? quote.high : close;
      const low = typeof quote.low === 'number' ? quote.low : close;

      return [
        {
          tanggal: quote.date.toISOString().slice(0, 10),
          open,
          high,
          low,
          close,
          harga: close,
        },
      ];
    });
  } catch (error) {
    console.warn(`Gagal mengambil histori ${kode}; memakai data fallback.`, error);
  }

  const isFallback = points.length === 0;
  if (isFallback) {
    points = buildFallbackPoints(stock);
  }

  return {
    kode: stock.kode,
    nama: stock.nama,
    hargaTerakhir: stock.hargaTerakhir,
    persenPerubahan: stock.persenPerubahan,
    points,
    source: isFallback ? 'database-fallback' : 'yahoo-finance',
  };
}
