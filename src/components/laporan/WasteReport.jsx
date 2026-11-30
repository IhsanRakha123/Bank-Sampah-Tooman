import { Download, Recycle } from 'lucide-react';
import { formatRupiah } from '../../utils/reportUtils';

/**
 * Tabel Laporan Jenis Sampah yang dihitung langsung dari detail item transaksi setoran.
 */
export default function WasteReport({ wasteReportData, onExportCsv }) {
  const handleExport = () => {
    const headers = [
      'Kode Sampah',
      'Nama Jenis Sampah',
      'Kategori',
      'Total Berat',
      'Satuan',
      'Harga Rata-rata',
      'Total Nilai Transaksi',
      'Jumlah Transaksi',
    ];
    const rows = wasteReportData.map((item) => [
      item.kodeSampah,
      item.nama,
      item.kategori,
      item.totalBerat,
      item.satuan,
      item.hargaRataRata,
      item.totalNilai,
      item.jumlahTransaksi,
    ]);
    onExportCsv('jenis_sampah', headers, rows);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Recycle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Laporan Jenis Sampah
            </h3>
            <p className="text-xs text-slate-500">
              Dihitung dari detail item transaksi setoran pada periode aktif
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={wasteReportData.length === 0}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-50 print:hidden sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV Jenis Sampah
        </button>
      </div>

      {wasteReportData.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">
          Belum ada setoran jenis sampah pada periode yang dipilih.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 print:overflow-visible">
          <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Nama Jenis Sampah</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">Total Berat</th>
                <th className="px-4 py-3">Satuan</th>
                <th className="px-4 py-3 text-right">Harga Rata-rata</th>
                <th className="px-4 py-3 text-right">Total Nilai</th>
                <th className="px-4 py-3 text-center">Jumlah Transaksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {wasteReportData.map((item) => (
                <tr key={item.kodeSampah} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{item.nama}</p>
                    <p className="text-[11px] text-slate-400">
                      {item.kodeSampah}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      {item.kategori}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-800">
                    {item.totalBerat.toLocaleString('id-ID', {
                      maximumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.satuan}</td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {formatRupiah(item.hargaRataRata)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">
                    {formatRupiah(item.totalNilai)}
                  </td>
                  <td className="px-4 py-3 text-center font-medium text-slate-700">
                    {item.jumlahTransaksi}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
