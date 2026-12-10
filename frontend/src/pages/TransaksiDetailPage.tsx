import { Link, useParams } from 'react-router-dom';

export function TransaksiDetailPage() {
  const { id } = useParams();

  return (
    <div className="rounded-2xl border border-[#E7DCC6] bg-white p-8 shadow-sm">
      <span className="inline-block rounded-full bg-[#FEF3C7] px-3 py-0.5 text-xs font-bold text-[#92400E]">
        Halaman Anggota 2
      </span>
      <h1 className="mt-2 text-xl font-bold text-[#231F1A]">Detail Transaksi #{id}</h1>
      <p className="mt-2 text-sm text-[#6B6257]">
        Halaman detail, edit, dan hapus transaksi ini dikerjakan oleh Anggota 2.
      </p>
      <Link
        to="/transaksi"
        className="mt-4 inline-block text-sm font-semibold text-[#B45309] hover:underline"
      >
        ← Kembali ke Daftar Transaksi
      </Link>
    </div>
  );
}
