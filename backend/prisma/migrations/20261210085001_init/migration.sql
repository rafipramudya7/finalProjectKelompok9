-- CreateEnum
CREATE TYPE "StatusPeriode" AS ENUM ('DRAFT', 'AKTIF', 'SELESAI_SURPLUS', 'SELESAI_DEFISIT', 'DIBATALKAN');

-- CreateEnum
CREATE TYPE "TipeTransaksi" AS ENUM ('PENGELUARAN', 'PEMASUKAN_TAMBAHAN');

-- CreateEnum
CREATE TYPE "TipeTransaksiSaham" AS ENUM ('BELI', 'JUAL');

-- CreateEnum
CREATE TYPE "TujuanDanaSaham" AS ENUM ('SALDO_INVESTASI', 'CELENGAN');

-- CreateTable
CREATE TABLE "PeriodeBulanan" (
    "id" SERIAL NOT NULL,
    "bulan" INTEGER NOT NULL,
    "tahun" INTEGER NOT NULL,
    "sanguBulanan" DOUBLE PRECISION NOT NULL,
    "status" "StatusPeriode" NOT NULL DEFAULT 'DRAFT',
    "sisaMasukCelengan" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "catatan" TEXT,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PeriodeBulanan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kategori" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "warna" TEXT NOT NULL DEFAULT '#3b82f6',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Kategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlokasiKategori" (
    "id" SERIAL NOT NULL,
    "periodeId" INTEGER NOT NULL,
    "kategoriId" INTEGER NOT NULL,
    "batasAlokasi" DOUBLE PRECISION NOT NULL,
    "terpakai" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "AlokasiKategori_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransaksiKeuangan" (
    "id" SERIAL NOT NULL,
    "periodeId" INTEGER NOT NULL,
    "alokasiId" INTEGER,
    "tipe" "TipeTransaksi" NOT NULL,
    "judul" TEXT NOT NULL,
    "nominal" DOUBLE PRECISION NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "catatan" TEXT,
    "isOverBudget" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransaksiKeuangan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tag" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransaksiTag" (
    "transaksiId" INTEGER NOT NULL,
    "tagId" INTEGER NOT NULL,

    CONSTRAINT "TransaksiTag_pkey" PRIMARY KEY ("transaksiId","tagId")
);

-- CreateTable
CREATE TABLE "DompetTabungan" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "saldoCelengan" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "saldoInvestasi" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DompetTabungan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Saham" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "sektor" TEXT,
    "hargaTerakhir" DOUBLE PRECISION NOT NULL,
    "perubahanHarian" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "persenPerubahan" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "terakhirSync" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Saham_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PortofolioSaham" (
    "id" SERIAL NOT NULL,
    "sahamId" INTEGER NOT NULL,
    "jumlahLot" INTEGER NOT NULL DEFAULT 0,
    "hargaRataRata" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PortofolioSaham_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransaksiSaham" (
    "id" SERIAL NOT NULL,
    "sahamId" INTEGER NOT NULL,
    "dompetId" INTEGER NOT NULL DEFAULT 1,
    "tipe" "TipeTransaksiSaham" NOT NULL,
    "tujuanDana" "TujuanDanaSaham" NOT NULL,
    "jumlahLot" INTEGER NOT NULL,
    "hargaPerLembar" DOUBLE PRECISION NOT NULL,
    "totalNominal" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransaksiSaham_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notifikasi" (
    "id" SERIAL NOT NULL,
    "periodeId" INTEGER NOT NULL,
    "pesan" TEXT NOT NULL,
    "sudahDibaca" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notifikasi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogAktivitas" (
    "id" SERIAL NOT NULL,
    "entitas" TEXT NOT NULL,
    "entitasId" INTEGER NOT NULL,
    "aksi" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogAktivitas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PeriodeBulanan_tahun_bulan_key" ON "PeriodeBulanan"("tahun", "bulan");

-- CreateIndex
CREATE UNIQUE INDEX "Kategori_nama_key" ON "Kategori"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "AlokasiKategori_periodeId_kategoriId_key" ON "AlokasiKategori"("periodeId", "kategoriId");

-- CreateIndex
CREATE UNIQUE INDEX "Tag_nama_key" ON "Tag"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "Saham_kode_key" ON "Saham"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "PortofolioSaham_sahamId_key" ON "PortofolioSaham"("sahamId");

-- AddForeignKey
ALTER TABLE "AlokasiKategori" ADD CONSTRAINT "AlokasiKategori_periodeId_fkey" FOREIGN KEY ("periodeId") REFERENCES "PeriodeBulanan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlokasiKategori" ADD CONSTRAINT "AlokasiKategori_kategoriId_fkey" FOREIGN KEY ("kategoriId") REFERENCES "Kategori"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransaksiKeuangan" ADD CONSTRAINT "TransaksiKeuangan_periodeId_fkey" FOREIGN KEY ("periodeId") REFERENCES "PeriodeBulanan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransaksiKeuangan" ADD CONSTRAINT "TransaksiKeuangan_alokasiId_fkey" FOREIGN KEY ("alokasiId") REFERENCES "AlokasiKategori"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransaksiTag" ADD CONSTRAINT "TransaksiTag_transaksiId_fkey" FOREIGN KEY ("transaksiId") REFERENCES "TransaksiKeuangan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransaksiTag" ADD CONSTRAINT "TransaksiTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PortofolioSaham" ADD CONSTRAINT "PortofolioSaham_sahamId_fkey" FOREIGN KEY ("sahamId") REFERENCES "Saham"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransaksiSaham" ADD CONSTRAINT "TransaksiSaham_sahamId_fkey" FOREIGN KEY ("sahamId") REFERENCES "Saham"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransaksiSaham" ADD CONSTRAINT "TransaksiSaham_dompetId_fkey" FOREIGN KEY ("dompetId") REFERENCES "DompetTabungan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifikasi" ADD CONSTRAINT "Notifikasi_periodeId_fkey" FOREIGN KEY ("periodeId") REFERENCES "PeriodeBulanan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
