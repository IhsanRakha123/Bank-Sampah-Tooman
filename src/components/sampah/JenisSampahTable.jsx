import { Pencil, Power, Recycle, Trash2 } from 'lucide-react';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

/**
 * Tabel daftar jenis sampah beserta tombol ubah status, edit, dan hapus.
 */
export default function JenisSampahTable({
  data,
  onToggleStatus,
  onEdit,
  onDelete,
}) {
  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Recycle className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-sm font-bold text-slate-900">
          Data jenis sampah tidak ditemukan
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Coba ubah kata kunci pencarian, filter kategori/status, atau tambahkan jenis sampah baru.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3.5 text-center">No</th>
              <th className="px-4 py-3.5">Kode Sampah</th>
              <th className="px-4 py-3.5">Nama Jenis Sampah</th>
              <th className="px-4 py-3.5">Kategori</th>
              <th className="px-4 py-3.5">Harga per Satuan</th>
              <th className="px-4 py-3.5">Satuan</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5 text-center">Aksi</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {data.map((item, index) => {
              const isAktif = item.status === 'Aktif';
              return (
                <tr
                  key={item.kode}
                  className="transition-colors hover:bg-emerald-50/30"
                >
                  <td className="px-4 py-3.5 text-center text-xs font-medium text-slate-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                      {item.kode}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-slate-900">
                    {item.nama}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex rounded-lg bg-emerald-50/70 px-2.5 py-1 text-xs font-medium text-emerald-700">
                      {item.kategori}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-emerald-700">
                    {formatRupiah(item.harga)}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{item.satuan}</td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        isAktif
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(item)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition-colors ${
                          isAktif
                            ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                        title={isAktif ? 'Nonaktifkan' : 'Aktifkan'}
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">
                          {isAktif ? 'Nonaktifkan' : 'Aktifkan'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="rounded-lg p-1.5 text-emerald-600 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                        title="Edit Jenis Sampah"
                        aria-label={`Edit ${item.nama}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        className="rounded-lg p-1.5 text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
                        title="Hapus Jenis Sampah"
                        aria-label={`Hapus ${item.nama}`}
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
    </div>
  );
}
