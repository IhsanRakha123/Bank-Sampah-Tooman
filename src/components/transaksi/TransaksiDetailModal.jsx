import { Leaf, Printer, X } from 'lucide-react';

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
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Modal detail transaksi setoran berbentuk nota rapi dengan dukungan cetak browser.
 */
export default function TransaksiDetailModal({ transaksi, onClose }) {
  if (!transaksi) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px] print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl print:max-h-none print:border-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 print:hidden">
          <h2 className="text-base font-bold text-slate-900">
            Detail Nota Transaksi
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup detail"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Isi Nota */}
        <div className="print-receipt space-y-5 p-6">
          {/* Kop Nota */}
          <div className="flex items-start justify-between border-b border-dashed border-slate-300 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  SIM Bank Sampah
                </p>
                <p className="text-xs text-slate-500">
                  Bukti Setoran Sampah Nasabah
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">No. Transaksi</p>
              <p className="text-sm font-bold text-emerald-700">
                {transaksi.id}
              </p>
            </div>
          </div>

          {/* Info Nasabah & Tanggal */}
          <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-xs">
            <div>
              <p className="text-slate-500">Nasabah</p>
              <p className="mt-0.5 font-bold text-slate-900">
                {transaksi.nasabahNama}
              </p>
              <p className="text-slate-600">{transaksi.nasabahId}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-500">Tanggal Setoran</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {formatTanggal(transaksi.tanggal)}
              </p>
              <p className="text-slate-600">
                Petugas: {transaksi.petugas || 'Pengurus'}
              </p>
            </div>
          </div>

          {/* Tabel Item Sampah */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-2.5">Jenis Sampah</th>
                  <th className="py-2.5 text-right">Berat/Jml</th>
                  <th className="py-2.5 text-right">Harga/Satuan</th>
                  <th className="py-2.5 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(transaksi.items || []).map((item, index) => (
                  <tr key={`${item.kodeSampah}-${index}`}>
                    <td className="py-2.5">
                      <p className="font-semibold text-slate-900">
                        {item.namaSampah}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {item.kodeSampah}
                      </p>
                    </td>
                    <td className="py-2.5 text-right text-slate-700">
                      {item.berat} {item.satuan}
                    </td>
                    <td className="py-2.5 text-right text-slate-700">
                      {formatRupiah(item.hargaSatuan)}
                    </td>
                    <td className="py-2.5 text-right font-semibold text-slate-900">
                      {formatRupiah(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Ringkasan Total */}
          <div className="space-y-2 border-t border-dashed border-slate-300 pt-4 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>Total Berat / Jumlah</span>
              <span className="font-semibold text-slate-900">
                {Number(transaksi.totalBerat || 0).toLocaleString('id-ID', {
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
            <div className="flex items-center justify-between text-base font-bold text-emerald-700">
              <span>Total Nilai Setoran</span>
              <span>{formatRupiah(transaksi.totalNilai)}</span>
            </div>
          </div>

          {/* Catatan */}
          {transaksi.catatan && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <span className="font-semibold text-slate-700">Catatan: </span>
              <span className="text-slate-600">{transaksi.catatan}</span>
            </div>
          )}
        </div>

        {/* Footer Tombol */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-4 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
          >
            <Printer className="h-4 w-4" />
            Cetak Nota
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-900"
          >
            Tutup Detail
          </button>
        </div>
      </div>
    </div>
  );
}
