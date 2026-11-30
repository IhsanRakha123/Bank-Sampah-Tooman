import { useEffect, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Printer, X } from 'lucide-react';
import CustomerReport from '../components/laporan/CustomerReport';
import FinancialReport from '../components/laporan/FinancialReport';
import ReportCharts from '../components/laporan/ReportCharts';
import ReportSummary from '../components/laporan/ReportSummary';
import TransactionReport from '../components/laporan/TransactionReport';
import WasteReport from '../components/laporan/WasteReport';
import PenarikanDetailModal from '../components/penarikan/PenarikanDetailModal';
import TransaksiDetailModal from '../components/transaksi/TransaksiDetailModal';
import { useBankSampah } from '../context/useBankSampah';
import { exportToCsv, formatTanggal, getPeriodRange } from '../utils/reportUtils';

const PERIOD_OPTIONS = [
  { id: 'today', label: 'Hari Ini' },
  { id: '7days', label: '7 Hari Terakhir' },
  { id: 'this_month', label: 'Bulan Ini' },
  { id: 'last_month', label: 'Bulan Sebelumnya' },
  { id: 'this_year', label: 'Tahun Ini' },
  { id: 'custom', label: 'Custom' },
];

/**
 * Halaman Laporan: menampilkan ringkasan statistik, grafik, laporan keuangan,
 * laporan transaksi, laporan jenis sampah, dan laporan nasabah berdasarkan data aktual.
 */
export default function ReportsPage() {
  const { nasabahList, sampahList, transaksiList, penarikanList } =
    useBankSampah();

  const [periodPreset, setPeriodPreset] = useState('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const [selectedSetoran, setSelectedSetoran] = useState(null);
  const [selectedPenarikan, setSelectedPenarikan] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const periodRange = useMemo(
    () => getPeriodRange(periodPreset, customStart, customEnd),
    [periodPreset, customStart, customEnd],
  );

  // Filter setoran berdasarkan tanggal transaksi sebenarnya & status valid
  const filteredSetoran = useMemo(() => {
    return transaksiList.filter((trx) => {
      if (trx.status !== 'Selesai') return false;
      const matchStart =
        !periodRange.startDate || trx.tanggal >= periodRange.startDate;
      const matchEnd =
        !periodRange.endDate || trx.tanggal <= periodRange.endDate;
      return matchStart && matchEnd;
    });
  }, [transaksiList, periodRange]);

  // Filter penarikan berdasarkan tanggal penarikan sebenarnya & status valid
  const filteredPenarikan = useMemo(() => {
    return penarikanList.filter((wd) => {
      if (wd.status !== 'Selesai') return false;
      const matchStart =
        !periodRange.startDate || wd.tanggal >= periodRange.startDate;
      const matchEnd =
        !periodRange.endDate || wd.tanggal <= periodRange.endDate;
      return matchStart && matchEnd;
    });
  }, [penarikanList, periodRange]);

  // Statistik ringkasan periode aktif (berat dikelompokkan per satuan)
  const summaryStats = useMemo(() => {
    const totalSetoran = filteredSetoran.reduce(
      (sum, t) => sum + (Number(t.totalNilai) || 0),
      0,
    );
    const totalPenarikan = filteredPenarikan.reduce(
      (sum, w) => sum + (Number(w.nominal) || 0),
      0,
    );

    const beratByUnit = {};
    for (const trx of filteredSetoran) {
      for (const item of trx.items || []) {
        const unit = item.satuan || 'Kg';
        const val = Number(item.berat) || 0;
        beratByUnit[unit] = Number(((beratByUnit[unit] || 0) + val).toFixed(2));
      }
    }

    const jumlahTransaksi = filteredSetoran.length + filteredPenarikan.length;
    const totalSaldoTerkini = nasabahList.reduce(
      (sum, n) => sum + (Number(n.saldo) || 0),
      0,
    );

    return {
      totalSetoran,
      totalPenarikan,
      beratByUnit,
      jumlahTransaksi,
      totalSaldoTerkini,
    };
  }, [filteredSetoran, filteredPenarikan, nasabahList]);

  // Agregasi Laporan Jenis Sampah langsung dari detail item transaksi setoran
  const wasteReportData = useMemo(() => {
    const kategoriMap = new Map(sampahList.map((s) => [s.kode, s.kategori]));
    const aggMap = new Map();

    for (const trx of filteredSetoran) {
      const seenCodesInTrx = new Set();

      for (const item of trx.items || []) {
        const curr = aggMap.get(item.kodeSampah) || {
          kodeSampah: item.kodeSampah,
          nama: item.namaSampah,
          kategori: kategoriMap.get(item.kodeSampah) || 'Lainnya',
          satuan: item.satuan || 'Kg',
          totalBerat: 0,
          totalNilai: 0,
          jumlahTransaksi: 0,
        };

        curr.totalBerat += Number(item.berat) || 0;
        curr.totalNilai += Number(item.subtotal) || 0;
        if (!seenCodesInTrx.has(item.kodeSampah)) {
          curr.jumlahTransaksi += 1;
          seenCodesInTrx.add(item.kodeSampah);
        }

        aggMap.set(item.kodeSampah, curr);
      }
    }

    return Array.from(aggMap.values())
      .map((row) => ({
        ...row,
        totalBerat: Number(row.totalBerat.toFixed(2)),
        hargaRataRata:
          row.totalBerat > 0 ? Math.round(row.totalNilai / row.totalBerat) : 0,
      }))
      .sort((a, b) => b.totalBerat - a.totalBerat);
  }, [filteredSetoran, sampahList]);

  const handleExportCsv = (type, headers, rows) => {
    const filename = `laporan_${type}_${periodRange.fileSuffix}.csv`;
    exportToCsv(filename, headers, rows);
    setFeedback(`File ${filename} berhasil diunduh.`);
  };

  const [todayDisplay] = useState(() =>
    formatTanggal(new Date().toISOString().split('T')[0]),
  );

  return (
    <div className="space-y-6">
      {/* Header Khusus Cetak (hanya tampil saat print) */}
      <div className="hidden border-b-2 border-slate-800 pb-4 print:block">
        <h1 className="text-xl font-bold text-slate-900">
          Laporan Aktivitas & Keuangan — SIM Bank Sampah
        </h1>
        <div className="mt-1 flex justify-between text-xs text-slate-600">
          <span>Periode: {periodRange.label}</span>
          <span>Tanggal Cetak: {todayDisplay}</span>
        </div>
      </div>

      {/* Header Halaman (disembunyikan saat print karena digantikan header cetak) */}
      <div className="flex flex-col justify-between gap-4 print:hidden sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Laporan
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan aktivitas dan laporan keuangan bank sampah.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
        >
          <Printer className="h-4 w-4" />
          Cetak Laporan
        </button>
      </div>

      {/* Bar Filter Periode Laporan */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="mr-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Calendar className="h-4 w-4 text-emerald-600" />
            <span>Periode:</span>
          </div>

          {PERIOD_OPTIONS.map((opt) => {
            const isActive = periodPreset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriodPreset(opt.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {periodPreset === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
            <span className="font-semibold text-slate-600">Rentang:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label="Tanggal mulai laporan"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
            />
            <span className="text-slate-400">s/d</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label="Tanggal akhir laporan"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
            />
          </div>
        )}
      </div>

      {/* Notifikasi Export CSV */}
      {feedback && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="font-medium">{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded-lg p-1 text-emerald-600 transition-colors hover:bg-emerald-100"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 1. Ringkasan Statistik */}
      <ReportSummary
        totalSetoran={summaryStats.totalSetoran}
        totalPenarikan={summaryStats.totalPenarikan}
        beratByUnit={summaryStats.beratByUnit}
        jumlahTransaksi={summaryStats.jumlahTransaksi}
        totalSaldoTerkini={summaryStats.totalSaldoTerkini}
        periodLabel={periodRange.label}
      />

      {/* 2. Grafik & Visualisasi */}
      <ReportCharts
        filteredSetoran={filteredSetoran}
        filteredPenarikan={filteredPenarikan}
        wasteReportData={wasteReportData}
      />

      {/* 3. Laporan Keuangan */}
      <FinancialReport
        filteredSetoran={filteredSetoran}
        filteredPenarikan={filteredPenarikan}
        totalSaldoTerkini={summaryStats.totalSaldoTerkini}
        onExportCsv={handleExportCsv}
      />

      {/* 4. Laporan Transaksi */}
      <TransactionReport
        filteredSetoran={filteredSetoran}
        filteredPenarikan={filteredPenarikan}
        onSelectSetoran={(trx) => setSelectedSetoran(trx)}
        onSelectPenarikan={(wd) => setSelectedPenarikan(wd)}
        onExportCsv={handleExportCsv}
      />

      {/* 5. Laporan Jenis Sampah */}
      <WasteReport
        wasteReportData={wasteReportData}
        onExportCsv={handleExportCsv}
      />

      {/* 6. Laporan Aktivitas Nasabah */}
      <CustomerReport
        nasabahList={nasabahList}
        filteredSetoran={filteredSetoran}
        filteredPenarikan={filteredPenarikan}
        onExportCsv={handleExportCsv}
      />

      {/* Modal Detail Transaksi Setoran & Penarikan */}
      <TransaksiDetailModal
        transaksi={selectedSetoran}
        onClose={() => setSelectedSetoran(null)}
      />
      <PenarikanDetailModal
        penarikan={selectedPenarikan}
        onClose={() => setSelectedPenarikan(null)}
      />
    </div>
  );
}
