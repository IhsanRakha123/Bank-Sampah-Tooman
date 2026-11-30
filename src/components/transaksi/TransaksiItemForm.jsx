import { Trash2 } from 'lucide-react';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

/**
 * Baris input detail satu jenis sampah pada form transaksi setoran.
 */
export default function TransaksiItemForm({
  index,
  item,
  sampahList,
  error,
  canRemove,
  onChangeSampah,
  onChangeBerat,
  onRemove,
}) {
  const beratNum = Number(item.berat) || 0;
  const hargaNum = Number(item.hargaSatuan) || 0;
  const subtotal = beratNum > 0 && hargaNum >= 0 ? Math.round(beratNum * hargaNum) : 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
        {/* Dropdown Jenis Sampah */}
        <div className="sm:col-span-5">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Jenis Sampah #{index + 1} <span className="text-rose-500">*</span>
          </label>
          <select
            value={item.kodeSampah}
            onChange={(e) => onChangeSampah(index, e.target.value)}
            className={`w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
              error?.kodeSampah
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
            }`}
          >
            <option value="">-- Pilih Jenis Sampah --</option>
            {sampahList.map((s) => {
              const isNonaktif = s.status !== 'Aktif';
              return (
                <option key={s.kode} value={s.kode} disabled={isNonaktif}>
                  {s.kode} - {s.nama} ({formatRupiah(s.harga)}/{s.satuan})
                  {isNonaktif ? ' [Nonaktif]' : ''}
                </option>
              );
            })}
          </select>
        </div>

        {/* Harga per Satuan */}
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Harga
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700">
            {item.kodeSampah ? formatRupiah(hargaNum) : '-'}
          </div>
        </div>

        {/* Input Berat / Jumlah */}
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Berat ({item.satuan || 'Satuan'}){' '}
            <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            min="0"
            step="0.1"
            value={item.berat}
            onChange={(e) => onChangeBerat(index, e.target.value)}
            placeholder="0"
            className={`w-full rounded-xl border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
              error?.berat
                ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
            }`}
          />
        </div>

        {/* Subtotal & Hapus Baris */}
        <div className="flex items-end justify-between gap-2 sm:col-span-3">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Subtotal
            </label>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-sm font-bold text-emerald-700">
              {formatRupiah(subtotal)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRemove(index)}
            disabled={!canRemove}
            title="Hapus baris"
            aria-label={`Hapus baris ${index + 1}`}
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {(error?.kodeSampah || error?.berat) && (
        <p className="mt-2 text-xs text-rose-600">
          {error.kodeSampah || error.berat}
        </p>
      )}
    </div>
  );
}
