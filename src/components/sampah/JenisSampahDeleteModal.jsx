import { AlertTriangle, X } from 'lucide-react';

/**
 * Dialog konfirmasi sebelum menghapus data jenis sampah.
 */
export default function JenisSampahDeleteModal({ item, onCancel, onConfirm }) {
  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup konfirmasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 className="mt-4 text-base font-bold text-slate-900">
          Hapus Jenis Sampah?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          Anda yakin ingin menghapus jenis sampah{' '}
          <span className="font-semibold text-slate-800">{item.nama}</span> (
          <span className="font-medium text-slate-700">{item.kode}</span>)?
          Tindakan ini tidak dapat dibatalkan.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onConfirm(item)}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
          >
            Ya, Hapus
          </button>
        </div>
      </div>
    </div>
  );
}
