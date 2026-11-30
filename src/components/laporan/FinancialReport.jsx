import { Download, Landmark } from 'lucide-react';
import { formatRupiah } from '../../utils/reportUtils';

function formatBulan(ym) {
  const [year, month] = ym.split('-');
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return ym;
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Bagian Laporan Keuangan: arus kas masuk (setoran), keluar (penarikan),
 * saldo tabungan saat ini, jumlah nasabah bertransaksi, dan rekap per bulan.
 */
export default function FinancialReport({
  filteredSetoran,
  filteredPenarikan,
  totalSaldoTerkini,
  onExportCsv,
}) {
  const totalMasuk = filteredSetoran.reduce(
    (sum, t) => sum + (Number(t.totalNilai) || 0),
    0,
  );
  const totalKeluar = filteredPenarikan.reduce(
    (sum, w) => sum + (Number(w.nominal) || 0),
    0,
  );

  const nasabahBertransaksi = new Set([
    ...filteredSetoran.map((t) => t.nasabahId),
    ...filteredPenarikan.map((w) => w.nasabahId),
  ]).size;

  // Rekap bulanan dari data aktual
  const monthMap = new Map();
  for (const t of filteredSetoran) {
    const ym = String(t.tanggal).slice(0, 7);
    const curr = monthMap.get(ym) || { masuk: 0, keluar: 0 };
    curr.masuk += Number(t.totalNilai) || 0;
    monthMap.set(ym, curr);
  }
  for (const w of filteredPenarikan) {
    const ym = String(w.tanggal).slice(0, 7);
    const curr = monthMap.get(ym) || { masuk: 0, keluar: 0 };
    curr.keluar += Number(w.nominal) || 0;
    monthMap.set(ym, curr);
  }

  const monthlyRows = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bulan, vals]) => ({
      bulan,
      bulanLabel: formatBulan(bulan),
      masuk: vals.masuk,
      keluar: vals.keluar,
      selisih: vals.masuk - vals.keluar,
    }));

  const handleExport = () => {
    const headers = [
      'Bulan',
      'Total Setoran (Masuk)',
      'Total Penarikan (Keluar)',
      'Selisih Periode',
    ];
    const rows = monthlyRows.map((r) => [
      r.bulanLabel,
      r.masuk,
      r.keluar,
      r.selisih,
    ]);
    onExportCsv('keuangan', headers, rows);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Landmark className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Laporan Keuangan
            </h3>
            <p className="text-xs text-slate-500">
              Ringkasan uang masuk (setoran), uang keluar (penarikan), dan saldo tabungan
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={monthlyRows.length === 0}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-50 print:hidden sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV Keuangan
        </button>
      </div>

      {/* Ringkasan 4 Angka Keuangan */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-xs text-slate-500">Total Uang Masuk (Setoran)</p>
          <p className="mt-1 text-base font-bold text-emerald-700">
            {formatRupiah(totalMasuk)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-xs text-slate-500">Total Uang Keluar (Penarikan)</p>
          <p className="mt-1 text-base font-bold text-amber-700">
            {formatRupiah(totalKeluar)}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
          <p className="text-xs text-emerald-800">Saldo Tabungan Saat Ini</p>
          <p className="mt-1 text-base font-bold text-emerald-700">
            {formatRupiah(totalSaldoTerkini)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-xs text-slate-500">Nasabah Bertransaksi</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {nasabahBertransaksi} nasabah
          </p>
        </div>
      </div>

      {/* Tabel Rekap Per Bulan */}
      {monthlyRows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">
          Belum ada data keuangan pada periode yang dipilih.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 print:overflow-visible">
          <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Bulan</th>
                <th className="px-4 py-3 text-right">Uang Masuk (Setoran)</th>
                <th className="px-4 py-3 text-right">Uang Keluar (Penarikan)</th>
                <th className="px-4 py-3 text-right">Selisih Arus Kas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthlyRows.map((row) => (
                <tr key={row.bulan}>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {row.bulanLabel}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                    {formatRupiah(row.masuk)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-amber-700">
                    {formatRupiah(row.keluar)}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-900">
                    {formatRupiah(row.selisih)}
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
