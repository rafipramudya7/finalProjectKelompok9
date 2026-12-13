import { ApiErrorResponse, ApiSuccess, ApiValidationError, PaginationMeta } from '../types/contracts';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const isRemoteHost =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1' &&
  window.location.hostname !== '[::1]';

const API_BASE_URL = (
  isRemoteHost && (!configuredBaseUrl || configuredBaseUrl.includes('localhost'))
    ? '/api'
    : configuredBaseUrl || '/api'
).replace(/\/+$/, '');

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly errors: ApiValidationError[];

  constructor(
    status: number,
    code: string,
    message: string,
    errors: ApiValidationError[] = []
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
    Object.setPrototypeOf(this, ApiClientError.prototype);
  }
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<{ data: T; message: string; meta?: PaginationMeta }> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  let json: ApiSuccess<T> | ApiErrorResponse | null = null;
  try {
    json = (await response.json()) as ApiSuccess<T> | ApiErrorResponse;
  } catch {
    throw new ApiClientError(
      response.status,
      'INVALID_JSON_RESPONSE',
      'Server mengembalikan respons yang tidak dapat dibaca'
    );
  }

  if (!response.ok || !json || json.success === false) {
    const errPayload = json as ApiErrorResponse | null;
    throw new ApiClientError(
      response.status,
      errPayload?.code || 'API_ERROR',
      errPayload?.message || `Permintaan gagal (HTTP ${response.status})`,
      errPayload?.errors || []
    );
  }

  return {
    data: json.data,
    message: json.message,
    meta: json.meta,
  };
}

const NAMA_BULAN_LIST = [
  '',
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatRupiah(nominal: number): string {
  const prefix = nominal < 0 ? '-Rp ' : 'Rp ';
  return `${prefix}${Math.abs(Math.round(nominal)).toLocaleString('id-ID')}`;
}

export function formatNamaBulan(bulan: number, tahun?: number): string {
  const nama = NAMA_BULAN_LIST[bulan] || `Bulan ${bulan}`;
  return tahun ? `${nama} ${tahun}` : nama;
}

export function formatTanggalWaktu(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
