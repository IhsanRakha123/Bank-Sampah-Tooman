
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

import PenarikanDetailModal from '../components/penarikan/PenarikanDetailModal';
import PenarikanFormModal from '../components/penarikan/PenarikanFormModal';
import PenarikanStats from '../components/penarikan/PenarikanStats';
import PenarikanTable from '../components/penarikan/PenarikanTable';
import { useBankSampah } from '../context/useBankSampah';

const ITEMS_PER_PAGE = 5;

// =========================================================
// GENERATE ID PENARIKAN
// =========================================================

function generateNextPenarikanId(list) {
  const existingIds = new Set(list.map((item) => item.id));

  let maxNum = list.reduce((max, item) => {
    const match = /^WD(\d+)$/.exec(item.id);

    if (!match) return max;

    const num = Number.parseInt(match[1], 10);

    return num > max ? num : max;
  }, 0);

  let candidate = '';

  do {
    maxNum += 1;
    candidate = `WD${String(maxNum).padStart(3, '0')}`;
  } while (existingIds.has(candidate));

  return candidate;
}

// =========================================================
// HALAMAN PENARIKAN
// =========================================================

export default function PenarikanPage() {
  const {
    nasabahList,
    penarikanList,
    addPenarikan,
    isLoadingPenarikan,
  } = useBankSampah();

  const [searchQuery, setSearchQuery] = useState('');
  const [tanggalFilter, setTanggalFilter] = useState('');
  const [nasabahFilter, setNasabahFilter] = useState('Semua');
  const [currentPage, setCurrentPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [detailPenarikan, setDetailPenarikan] = useState(null);

  const [feedback, setFeedback] = useState(null);

  // =========================================================
  // HILANGKAN NOTIFIKASI OTOMATIS
  // =========================================================

  useEffect(() => {
    if (!feedback) return;

    const timer = setTimeout(() => {
      setFeedback(null);
    }, 4000);

    return () => clearTimeout(timer);
  }, [feedback]);

  // =========================================================
  // FILTER DATA PENARIKAN
  // =========================================================

  const filteredPenarikan = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return penarikanList.filter((wd) => {
      const matchSearch =
        !keyword ||
        String(wd.id || '').toLowerCase().includes(keyword) ||
        String(wd.nasabahNama || '')
          .toLowerCase()
          .includes(keyword);

      const matchTanggal =
        !tanggalFilter || wd.tanggal === tanggalFilter;

      const matchNasabah =
        nasabahFilter === 'Semua' ||
        wd.nasabahId === nasabahFilter;

      return matchSearch && matchTanggal && matchNasabah;
    });
  }, [
    penarikanList,
    searchQuery,
    tanggalFilter,
    nasabahFilter,
  ]);

  // =========================================================
  // PAGINATION
  // =========================================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPenarikan.length / ITEMS_PER_PAGE),
  );

  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;

  const paginatedPenarikan = filteredPenarikan.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  // =========================================================
  // GENERATE NOMOR PENARIKAN
  // =========================================================

  const nextId = useMemo(
    () => generateNextPenarikanId(penarikanList),
    [penarikanList],
  );

  // =========================================================
  // SIMPAN PENARIKAN KE SUPABASE
  // =========================================================

  const handleSavePenarikan = async (newPenarikan) => {
    if (isSaving) return;

    setIsSaving(true);
    setFeedback(null);

    try {
      // Simpan ke Supabase melalui RPC
      await addPenarikan(newPenarikan);

      // Tutup modal hanya jika berhasil
      setIsFormOpen(false);
      setCurrentPage(1);

      setFeedback({
        type: 'success',
        message:
          `Penarikan ${newPenarikan.id} untuk ` +
          `${newPenarikan.nasabahNama} berhasil disimpan. ` +
          `Saldo nasabah telah diperbarui.`,
      });
    } catch (error) {
      console.error('Gagal menyimpan penarikan:', error);

      setFeedback({
        type: 'error',
        message:
          error.message ||
          'Terjadi kesalahan saat menyimpan penarikan.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // =========================================================
  // TAMPILAN
  // =========================================================

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Penarikan Saldo Nasabah
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Catat penarikan tunai dari tabungan nasabah
            dengan validasi saldo otomatis.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsFormOpen(true)}
          disabled={isLoadingPenarikan || isSaving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Penarikan Baru
        </button>
      </div>

      {/* STATISTIK */}
      <PenarikanStats penarikanList={penarikanList} />

      {/* FEEDBACK */}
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
            onClick={() => setFeedback(null)}
            className="rounded-lg p-1 transition-colors hover:bg-black/5"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* FILTER */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        {/* PENCARIAN */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari ID penarikan (WD001) atau nama nasabah..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        {/* FILTER TANGGAL & NASABAH */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {/* FILTER TANGGAL */}
          <div className="relative flex items-center gap-1.5">
            <Calendar className="hidden h-4 w-4 text-slate-400 sm:block" />

            <input
              type="date"
              value={tanggalFilter}
              onChange={(e) => {
                setTanggalFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter tanggal penarikan"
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

          {/* FILTER NASABAH */}
          <div className="flex items-center gap-2">
            <Users className="hidden h-4 w-4 text-slate-400 sm:block" />

            <select
              value={nasabahFilter}
              onChange={(e) => {
                setNasabahFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter nasabah penarikan"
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

      {/* LOADING PENARIKAN */}
      {isLoadingPenarikan ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
          <LoaderCircle className="h-5 w-5 animate-spin" />
          Memuat riwayat penarikan...
        </div>
      ) : (
        /* TABEL RIWAYAT */
        <PenarikanTable
          data={paginatedPenarikan}
          startIndex={startIndex}
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredPenarikan.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
          onViewDetail={(wd) => setDetailPenarikan(wd)}
        />
      )}

      {/* MODAL FORM */}
      {isFormOpen && (
        <PenarikanFormModal
          nextId={nextId}
          nasabahList={nasabahList}
          onClose={() => {
            if (!isSaving) {
              setIsFormOpen(false);
            }
          }}
          onSubmit={handleSavePenarikan}
        />
      )}

      {/* MODAL DETAIL */}
      <PenarikanDetailModal
        penarikan={detailPenarikan}
        onClose={() => setDetailPenarikan(null)}
      />
    </div>
  );
}
