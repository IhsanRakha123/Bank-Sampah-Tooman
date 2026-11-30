import { ArrowUpFromLine, ChevronLeft, ChevronRight, Eye } from 'lucide-react';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

function formatTanggal(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Tabel riwayat penarikan saldo nasabah beserta tombol detail dan pagination.
 */
export default function PenarikanTable({
  data,
  startIndex,
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onViewDetail,
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <ArrowUpFromLine className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-sm font-bold text-slate-900">
          Riwayat penarikan tidak ditemukan
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Coba ubah filter pencarian, tanggal, atau catat penarikan saldo baru.
        </p>
      </div>
    );
  }

  const endItem = Math.min(startIndex + data.length, totalItems);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3.5 text-center">No</th>
              <th className="px-4 py-3.5">ID Penarikan</th>
              <th className="px-4 py-3.5">Tanggal</th>
              <th className="px-4 py-3.5">ID Nasabah</th>
              <th className="px-4 py-3.5">Nama Nasabah</th>
              <th className="px-4 py-3.5">Nominal Penarikan</th>
              <th className="px-4 py-3.5">Keterangan</th>
              <th className="px-4 py-3.5">Petugas</th>
              <th className="px-4 py-3.5 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {data.map((wd, index) => (
              <tr
                key={wd.id}
                onClick={() => onViewDetail(wd)}
                className="cursor-pointer transition-colors hover:bg-emerald-50/30"
              >
                <td className="px-4 py-3.5 text-center text-xs font-medium text-slate-500">
                  {startIndex + index + 1}
                </td>
                <td className="px-4 py-3.5">
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    {wd.id}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  {formatTanggal(wd.tanggal)}
                </td>
                <td className="px-4 py-3.5">
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    {wd.nasabahId}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-semibold text-slate-900">
                  {wd.nasabahNama}
                </td>
                <td className="px-4 py-3.5 font-bold text-slate-900">
                  {formatRupiah(wd.nominal)}
                </td>
                <td
                  className="max-w-[200px] truncate px-4 py-3.5 text-slate-600"
                  title={wd.keterangan || '-'}
                >
                  {wd.keterangan || '-'}
                </td>
                <td className="px-4 py-3.5 text-slate-600">
                  {wd.petugas || '-'}
                </td>
                <td
                  className="px-4 py-3.5 text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onViewDetail(wd)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Detail
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 sm:flex-row">
        <p className="text-xs text-slate-500">
          Menampilkan{' '}
          <span className="font-semibold text-slate-700">{startIndex + 1}</span>
          –<span className="font-semibold text-slate-700">{endItem}</span> dari{' '}
          <span className="font-semibold text-slate-700">{totalItems}</span>{' '}
          penarikan
          {totalPages > 1 ? ` (${itemsPerPage} per halaman)` : ''}
        </p>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Sebelumnya
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold transition-colors ${
                  page === currentPage
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Berikutnya
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
