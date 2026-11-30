
import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Plus,
  Search,
  Users,
  X,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react';

import TransaksiDetailModal from '../components/transaksi/TransaksiDetailModal';
import TransaksiFormModal from '../components/transaksi/TransaksiFormModal';
import TransaksiStats from '../components/transaksi/TransaksiStats';
import TransaksiTable from '../components/transaksi/TransaksiTable';
import { useBankSampah } from '../context/useBankSampah';

const ITEMS_PER_PAGE = 5;

function generateNextTransaksiId(list) {
  const existingIds = new Set(list.map((item) => item.id));

  let maxNum = list.reduce((max, item) => {
    const match = /^TRX(\d+)$/.exec(item.id);

    if (!match) return max;

    const num = Number.parseInt(match[1], 10);
    return num > max ? num : max;
  }, 0);

  let candidate = '';

  do {
    maxNum += 1;
    candidate = `TRX${String(maxNum).padStart(3, '0')}`;
  } while (existingIds.has(candidate));

  return candidate;
}

/**
 * Halaman Manajemen Transaksi Setoran Sampah.
 */
export default function TransaksiPage() {
  const {
    nasabahList,
    sampahList,
    transaksiList,
    addTransaksi,
    isLoadingTransaksi,
  } = useBankSampah();

  const [searchQuery, setSearchQuery] = useState('');
  const [tanggalFilter, setTanggalFilter] = useState('');
  const [nasabahFilter, setNasabahFilter] = useState('Semua');
  const [currentPage, setCurrentPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [detailTransaksi, setDetailTransaksi] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // =========================================================
  // HILANGKAN FEEDBACK OTOMATIS
  // =========================================================
  useEffect(() => {
    if (!feedback) return;

    const timer = setTimeout(() => {
      setFeedback(null);
    }, 5000);

    return () => clearTimeout(timer);
  }, [feedback]);

  // =========================================================
  // FILTER TRANSAKSI
  // =========================================================
  const filteredTransaksi = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return transaksiList.filter((trx) => {
      const matchSearch =
        !keyword ||
        String(trx.id || '').toLowerCase().includes(keyword) ||
        String(trx.nasabahNama || '').toLowerCase().includes(keyword);

      const matchTanggal =
        !tanggalFilter || trx.tanggal === tanggalFilter;

      const matchNasabah =
        nasabahFilter === 'Semua' ||
        trx.nasabahId === nasabahFilter;

      return matchSearch && matchTanggal && matchNasabah;
    });
  }, [
    transaksiList,
    searchQuery,
    tanggalFilter,
    nasabahFilter,
  ]);

  // =========================================================
  // PAGINATION
  // =========================================================
  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransaksi.length / ITEMS_PER_PAGE),
  );

  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;

  const paginatedTransaksi = filteredTransaksi.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  // =========================================================
  // GENERATE NOMOR TRANSAKSI
  // =========================================================
  const nextId = useMemo(
    () => generateNextTransaksiId(transaksiList),
    [transaksiList],
  );

  // =========================================================
  // SIMPAN TRANSAKSI KE SUPABASE
  // =========================================================
  const handleSaveTransaksi = async (newTransaksi) => {
    if (isSaving) return;

    setIsSaving(true);
    setFeedback(null);

    try {
      // Simpan melalui fungsi Provider (Supabase RPC)
      await addTransaksi(newTransaksi);

      // Jika berhasil, modal ditutup
      setIsFormOpen(false);
      setCurrentPage(1);

      setFeedback({
        type: 'success',
        message: `Transaksi ${newTransaksi.id} untuk ${newTransaksi.nasabahNama} berhasil disimpan ke database. Saldo nasabah telah diperbarui.`,
      });
    } catch (error) {
      console.error('Gagal menyimpan transaksi:', error);

      // Jika gagal, modal tetap terbuka
      setFeedback({
        type: 'error',
        message:
          error.message ||
          'Terjadi kesalahan saat menyimpan transaksi. Silakan coba kembali.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // =========================================================
  // RESET FEEDBACK
  // =========================================================
  const handleCloseFeedback = () => {
    setFeedback(null);
  };

  // =========================================================
  // UI
  // =========================================================
  return (
    <div className="space-y-6">
      {/* Header Halaman & Tombol Transaksi Baru */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Transaksi Setoran Sampah
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Catat setoran sampah nasabah, hitung subtotal otomatis,
            dan cetak nota transaksi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setIsFormOpen(true);
          }}
          disabled={isSaving || isLoadingTransaksi}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoadingTransaksi ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}

          {isLoadingTransaksi
            ? 'Memuat Transaksi...'
            : 'Transaksi Baru'}
        </button>
      </div>

      {/* Kartu Statistik */}
      <TransaksiStats transaksiList={transaksiList} />

      {/* Feedback Notifikasi */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            )}

            <span className="font-medium">
              {feedback.message}
            </span>
          </div>

          <button
            type="button"
            onClick={handleCloseFeedback}
            className={`rounded-lg p-1 transition-colors ${
              feedback.type === 'success'
                ? 'text-emerald-600 hover:bg-emerald-100'
                : 'text-red-600 hover:bg-red-100'
            }`}
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Bar Pencarian & Filter Tanggal / Nasabah */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        {/* Pencarian */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari nomor transaksi (TRX001) atau nama nasabah..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        {/* Filter */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* Filter Tanggal */}
          <div className="relative flex items-center gap-1.5">
            <Calendar className="hidden h-4 w-4 text-slate-400 sm:block" />

            <input
              type="date"
              value={tanggalFilter}
              onChange={(e) => {
                setTanggalFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter berdasarkan tanggal"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-44"
            />

            {tanggalFilter && (
              <button
                type="button"
                onClick={() => {
                  setTanggalFilter('');
                  setCurrentPage(1);
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Reset filter tanggal"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter Nasabah */}
          <div className="flex items-center gap-2">
            <Users className="hidden h-4 w-4 text-slate-400 sm:block" />

            <select
              value={nasabahFilter}
              onChange={(e) => {
                setNasabahFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter berdasarkan nasabah"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-52"
            >
              <option value="Semua">Semua Nasabah</option>

              {nasabahList.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.id} — {n.nama}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Riwayat Transaksi */}
      <TransaksiTable
        data={paginatedTransaksi}
        startIndex={startIndex}
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredTransaksi.length}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={setCurrentPage}
        onViewDetail={(trx) => setDetailTransaksi(trx)}
      />

      {/* Modal Form Transaksi Baru */}
      {isFormOpen && (
        <TransaksiFormModal
          nextId={nextId}
          nasabahList={nasabahList}
          sampahList={sampahList}
          onClose={() => {
            if (!isSaving) {
              setIsFormOpen(false);
            }
          }}
          onSubmit={handleSaveTransaksi}
        />
      )}

      {/* Modal Detail Nota Transaksi */}
      <TransaksiDetailModal
        transaksi={detailTransaksi}
        onClose={() => setDetailTransaksi(null)}
      />
    </div>
  );
}
