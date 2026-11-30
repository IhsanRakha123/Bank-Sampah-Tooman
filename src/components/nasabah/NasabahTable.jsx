import { ChevronLeft, ChevronRight, Eye, Pencil, Trash2, Users } from 'lucide-react';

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
 * Tabel daftar nasabah Bank Sampah beserta tombol aksi dan pagination.
 */
export default function NasabahTable({
  data,
  startIndex,
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onViewDetail,
  onEdit,
  onDelete,
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Users className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-sm font-bold text-slate-900">
          Data nasabah tidak ditemukan
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Coba ubah kata kunci pencarian atau filter status, atau tambahkan nasabah baru.
        </p>
      </div>
    );
  }

  const endItem = Math.min(startIndex + data.length, totalItems);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3.5 text-center">No</th>
              <th className="px-4 py-3.5">ID Nasabah</th>
              <th className="px-4 py-3.5">Nama Lengkap</th>
              <th className="px-4 py-3.5">Alamat</th>
              <th className="px-4 py-3.5">Nomor Telepon</th>
              <th className="px-4 py-3.5">Tanggal Bergabung</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {data.map((nasabah, index) => {
              const isAktif = nasabah.status === 'Aktif';
              return (
                <tr
                  key={nasabah.id}
                  onClick={() => onViewDetail(nasabah)}
                  className="cursor-pointer transition-colors hover:bg-emerald-50/40"
                >
                  <td className="px-4 py-3.5 text-center text-xs font-medium text-slate-500">
                    {startIndex + index + 1}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                      {nasabah.id}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">
                    {nasabah.nama}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-3.5 text-slate-600" title={nasabah.alamat}>
                    {nasabah.alamat}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {nasabah.telepon}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {formatTanggal(nasabah.tanggalBergabung)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        isAktif
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {nasabah.status}
                    </span>
                  </td>
                  <td
                    className="px-4 py-3.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDetail(nasabah)}
                        className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                        title="Lihat Detail"
                        aria-label={`Detail ${nasabah.nama}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(nasabah)}
                        className="rounded-lg p-1.5 text-emerald-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                        title="Edit Nasabah"
                        aria-label={`Edit ${nasabah.nama}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(nasabah)}
                        className="rounded-lg p-1.5 text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                        title="Hapus Nasabah"
                        aria-label={`Hapus ${nasabah.nama}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 sm:flex-row">
        <p className="text-xs text-slate-500">
          Menampilkan <span className="font-semibold text-slate-700">{startIndex + 1}</span>–
          <span className="font-semibold text-slate-700">{endItem}</span> dari{' '}
          <span className="font-semibold text-slate-700">{totalItems}</span> nasabah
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
