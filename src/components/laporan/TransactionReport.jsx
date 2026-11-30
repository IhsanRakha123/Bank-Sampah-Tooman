import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Search,
} from 'lucide-react';
import {
  formatRupiah,
  formatTanggal,
  formatWeightMap,
  groupWeightByUnit,
} from '../../utils/reportUtils';

const ITEMS_PER_PAGE = 5;

/**
 * Tabel Laporan Transaksi (gabungan Setoran & Penarikan pada periode aktif)
 * dengan fitur pencarian, filter jenis, sorting, pagination, detail, dan Export CSV.
 */
export default function TransactionReport({
  filteredSetoran,
  filteredPenarikan,
  onSelectSetoran,
  onSelectPenarikan,
  onExportCsv,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [jenisFilter, setJenisFilter] = useState('Semua');
  const [sortBy, setSortBy] = useState('tanggal_desc');
  const [currentPage, setCurrentPage] = useState(1);

  const combinedRows = useMemo(() => {
    const setoranRows = filteredSetoran.map((trx) => {
      const unitMap = groupWeightByUnit(trx.items || []);
      return {
        id: trx.id,
        tanggal: trx.tanggal,
        jenis: 'Setoran',
        nasabahId: trx.nasabahId,
        nasabahNama: trx.nasabahNama,
        totalBeratText: formatWeightMap(unitMap),
        totalNilai: Number(trx.totalNilai) || 0,
        keterangan:
          trx.catatan ||
          (trx.items?.length
            ? trx.items.map((i) => i.namaSampah).join(', ')
            : '-'),
        raw: trx,
      };
    });

    const penarikanRows = filteredPenarikan.map((wd) => ({
      id: wd.id,
      tanggal: wd.tanggal,
      jenis: 'Penarikan',
      nasabahId: wd.nasabahId,
      nasabahNama: wd.nasabahNama,
      totalBeratText: '-',
      totalNilai: Number(wd.nominal) || 0,
      keterangan: wd.keterangan || 'Penarikan saldo',
      raw: wd,
    }));

    return [...setoranRows, ...penarikanRows];
  }, [filteredSetoran, filteredPenarikan]);

  const processedRows = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    const filtered = combinedRows.filter((row) => {
      const matchSearch =
        !keyword ||
        row.id.toLowerCase().includes(keyword) ||
        row.nasabahNama.toLowerCase().includes(keyword);

      const matchJenis = jenisFilter === 'Semua' || row.jenis === jenisFilter;

      return matchSearch && matchJenis;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'tanggal_asc') {
        return String(a.tanggal).localeCompare(String(b.tanggal));
      }
      if (sortBy === 'nilai_desc') {
        return b.totalNilai - a.totalNilai;
      }
      if (sortBy === 'nilai_asc') {
        return a.totalNilai - b.totalNilai;
      }
      // default tanggal_desc
      const cmp = String(b.tanggal).localeCompare(String(a.tanggal));
      return cmp !== 0 ? cmp : String(b.id).localeCompare(String(a.id));
    });
  }, [combinedRows, searchQuery, jenisFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(processedRows.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedRows = processedRows.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const handleExport = () => {
    const headers = [
      'No',
      'ID Transaksi',
      'Tanggal',
      'Jenis Transaksi',
      'ID Nasabah',
      'Nama Nasabah',
      'Total Berat',
      'Total Nilai',
      'Keterangan',
    ];
    const rows = processedRows.map((row, idx) => [
      idx + 1,
      row.id,
      row.tanggal,
      row.jenis,
      row.nasabahId,
      row.nasabahNama,
      row.totalBeratText,
      row.totalNilai,
      row.keterangan,
    ]);
    onExportCsv('transaksi', headers, rows);
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-col justify-between gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Laporan Transaksi
            </h3>
            <p className="text-xs text-slate-500">
              Gabungan transaksi setoran dan penarikan sesuai filter aktif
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
          Export CSV Transaksi
        </button>
      </div>

      {/* Pencarian, Filter Jenis & Sorting */}
      <div className="mb-4 flex flex-col gap-3 print:hidden lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari ID transaksi atau nama nasabah..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={jenisFilter}
            onChange={(e) => {
              setJenisFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter jenis transaksi laporan"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="Semua">Semua Jenis</option>
            <option value="Setoran">Setoran</option>
            <option value="Penarikan">Penarikan</option>
          </select>

          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Urutkan transaksi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="tanggal_desc">Tanggal Terbaru</option>
              <option value="tanggal_asc">Tanggal Terlama</option>
              <option value="nilai_desc">Nilai Terbesar</option>
              <option value="nilai_asc">Nilai Terkecil</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel */}
      {processedRows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-6 text-center text-xs text-slate-400">
          Tidak ada transaksi yang sesuai dengan filter.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-200 print:overflow-visible">
            <table className="w-full min-w-[920px] text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-3.5 py-3 text-center">No</th>
                  <th className="px-3.5 py-3">ID Transaksi</th>
                  <th className="px-3.5 py-3">Tanggal</th>
                  <th className="px-3.5 py-3">Jenis</th>
                  <th className="px-3.5 py-3">ID Nasabah</th>
                  <th className="px-3.5 py-3">Nama Nasabah</th>
                  <th className="px-3.5 py-3 text-right">Total Berat</th>
                  <th className="px-3.5 py-3 text-right">Total Nilai</th>
                  <th className="px-3.5 py-3">Keterangan</th>
                  <th className="px-3.5 py-3 text-center print:hidden">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedRows.map((row, index) => {
                  const isSetoran = row.jenis === 'Setoran';
                  return (
                    <tr
                      key={`${row.jenis}-${row.id}`}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-3.5 py-3 text-center text-xs text-slate-500">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-slate-800">
                        {row.id}
                      </td>
                      <td className="px-3.5 py-3 text-slate-600">
                        {formatTanggal(row.tanggal)}
                      </td>
                      <td className="px-3.5 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            isSetoran
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-amber-200 bg-amber-50 text-amber-700'
                          }`}
                        >
                          {row.jenis}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 text-xs font-medium text-slate-600">
                        {row.nasabahId}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-slate-900">
                        {row.nasabahNama}
                      </td>
                      <td className="px-3.5 py-3 text-right text-slate-700">
                        {row.totalBeratText}
                      </td>
                      <td
                        className={`px-3.5 py-3 text-right font-bold ${
                          isSetoran ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {formatRupiah(row.totalNilai)}
                      </td>
                      <td
                        className="max-w-[180px] truncate px-3.5 py-3 text-xs text-slate-600"
                        title={row.keterangan}
                      >
                        {row.keterangan}
                      </td>
                      <td className="px-3.5 py-3 text-center print:hidden">
                        <button
                          type="button"
                          onClick={() =>
                            isSetoran
                              ? onSelectSetoran(row.raw)
                              : onSelectPenarikan(row.raw)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-slate-500 print:hidden sm:flex-row">
              <span>
                Halaman {safePage} dari {totalPages} ({processedRows.length}{' '}
                transaksi)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage - 1)}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(safePage + 1)}
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
