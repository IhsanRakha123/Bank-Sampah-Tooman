import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search, Users } from 'lucide-react';
import { formatRupiah, formatWeightMap } from '../../utils/reportUtils';

/**
 * Tabel Laporan Aktivitas Nasabah pada periode aktif
 * dengan fitur pencarian, sorting, dan pemisahan satuan berat (Kg, Liter, Unit).
 */
export default function CustomerReport({
  nasabahList,
  filteredSetoran,
  filteredPenarikan,
  onExportCsv,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('setoran_desc');

  const customerRows = useMemo(() => {
    const setoranMap = new Map();
    for (const trx of filteredSetoran) {
      const curr = setoranMap.get(trx.nasabahId) || {
        jumlahSetoran: 0,
        beratByUnit: {},
        totalNilaiSetoran: 0,
      };
      curr.jumlahSetoran += 1;
      curr.totalNilaiSetoran += Number(trx.totalNilai) || 0;

      for (const item of trx.items || []) {
        const unit = item.satuan || 'Kg';
        const val = Number(item.berat) || 0;
        curr.beratByUnit[unit] = Number(
          ((curr.beratByUnit[unit] || 0) + val).toFixed(2),
        );
      }

      setoranMap.set(trx.nasabahId, curr);
    }

    const penarikanMap = new Map();
    for (const wd of filteredPenarikan) {
      const prev = penarikanMap.get(wd.nasabahId) || 0;
      penarikanMap.set(wd.nasabahId, prev + (Number(wd.nominal) || 0));
    }

    return nasabahList.map((nsb) => {
      const s = setoranMap.get(nsb.id) || {
        jumlahSetoran: 0,
        beratByUnit: {},
        totalNilaiSetoran: 0,
      };
      const totalPenarikanPeriode = penarikanMap.get(nsb.id) || 0;

      return {
        id: nsb.id,
        nama: nsb.nama,
        jumlahSetoran: s.jumlahSetoran,
        beratByUnit: s.beratByUnit,
        beratKg: Number(s.beratByUnit.Kg || 0),
        beratText:
          s.jumlahSetoran > 0 ? formatWeightMap(s.beratByUnit) : '0 Kg',
        totalNilaiSetoran: s.totalNilaiSetoran,
        totalPenarikan: totalPenarikanPeriode,
        saldoSaatIni: Number(nsb.saldo) || 0,
      };
    });
  }, [nasabahList, filteredSetoran, filteredPenarikan]);

  const processedRows = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    const filtered = customerRows.filter((row) => {
      if (!keyword) return true;
      return (
        row.nama.toLowerCase().includes(keyword) ||
        row.id.toLowerCase().includes(keyword)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'berat_desc') return b.beratKg - a.beratKg;
      if (sortBy === 'saldo_desc') return b.saldoSaatIni - a.saldoSaatIni;
      if (sortBy === 'id_asc') return a.id.localeCompare(b.id);
      return b.totalNilaiSetoran - a.totalNilaiSetoran;
    });
  }, [customerRows, searchQuery, sortBy]);

  const handleExport = () => {
    const headers = [
      'ID Nasabah',
      'Nama Nasabah',
      'Jumlah Setoran',
      'Total Berat Sampah',
      'Total Nilai Setoran',
      'Total Penarikan',
      'Saldo Saat Ini',
    ];
    const rows = processedRows.map((r) => [
      r.id,
      r.nama,
      r.jumlahSetoran,
      r.beratText,
      r.totalNilaiSetoran,
      r.totalPenarikan,
      r.saldoSaatIni,
    ]);
    onExportCsv('nasabah', headers, rows);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Laporan Aktivitas Nasabah
            </h3>
            <p className="text-xs text-slate-500">
              Rekap setoran & penarikan nasabah pada periode aktif beserta saldo saat ini
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={processedRows.length === 0}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-50 print:hidden sm:self-auto"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV Nasabah
        </button>
      </div>

      {/* Pencarian & Sorting */}
      <div className="mb-4 flex flex-col gap-3 print:hidden sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama atau ID nasabah..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Urutkan laporan nasabah"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="setoran_desc">Total Setoran Tertinggi</option>
            <option value="berat_desc">Total Berat (Kg) Tertinggi</option>
            <option value="saldo_desc">Saldo Terbesar</option>
            <option value="id_asc">ID Nasabah (A-Z)</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 print:overflow-visible">
        <table className="w-full min-w-[820px] text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">ID Nasabah</th>
              <th className="px-4 py-3">Nama Nasabah</th>
              <th className="px-4 py-3 text-center">Jml Setoran</th>
              <th className="px-4 py-3 text-right">Total Berat</th>
              <th className="px-4 py-3 text-right">Nilai Setoran</th>
              <th className="px-4 py-3 text-right">Penarikan</th>
              <th className="px-4 py-3 text-right">Saldo Saat Ini</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {processedRows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/80">
                <td className="px-4 py-3">
                  <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                    {row.id}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {row.nama}
                </td>
                <td className="px-4 py-3 text-center text-slate-700">
                  {row.jumlahSetoran}
                </td>
                <td className="px-4 py-3 text-right text-slate-700">
                  {row.beratText}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                  {formatRupiah(row.totalNilaiSetoran)}
                </td>
                <td className="px-4 py-3 text-right text-amber-700">
                  {formatRupiah(row.totalPenarikan)}
                </td>
                <td className="px-4 py-3 text-right font-bold text-slate-900">
                  {formatRupiah(row.saldoSaatIni)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
