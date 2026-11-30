import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Search, Users, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import DeleteConfirmModal from '../components/nasabah/DeleteConfirmModal';
import NasabahDetailModal from '../components/nasabah/NasabahDetailModal';
import NasabahFormModal from '../components/nasabah/NasabahFormModal';
import NasabahTable from '../components/nasabah/NasabahTable';
import { useBankSampah } from '../context/useBankSampah';

const ITEMS_PER_PAGE = 5;

/**
 * Mengubah data Supabase ke format yang digunakan UI.
 */
function mapNasabahFromDB(row) {
  return {
    id: row.kode_nasabah,
    supabaseId: row.id,
    nama: row.nama,
    alamat: row.alamat || '',
    telepon: row.nomor_telepon || '',
    tanggalBergabung: row.tanggal_daftar,
    status: row.status,
    saldo: 0,
    totalSetoran: 0,
    totalPenarikan: 0,
    jumlahTransaksi: 0,
  };
}

/**
 * Menghasilkan kode nasabah berikutnya.
 * Contoh NSB001, NSB002, NSB003.
 */
function generateNextId(list) {
  const maxNum = list.reduce((max, item) => {
    const match = /^NSB(\d+)$/.exec(item.id);
    if (!match) return max;

    const num = Number.parseInt(match[1], 10);
    return num > max ? num : max;
  }, 0);

  return `NSB${String(maxNum + 1).padStart(3, '0')}`;
}

export default function NasabahPage() {
  const { nasabahList, setNasabahList } = useBankSampah();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [currentPage, setCurrentPage] = useState(1);

  const [formModal, setFormModal] = useState({
    isOpen: false,
    mode: 'add',
    data: null,
  });

  const [detailNasabah, setDetailNasabah] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Notifikasi otomatis hilang setelah 3,5 detik
  useEffect(() => {
    if (!feedback) return;

    const timer = setTimeout(() => setFeedback(null), 3500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const showFeedback = (message, type = 'success') => {
    setFeedback({ message, type });
  };

  // ==========================================
  // 1. AMBIL DATA NASABAH DARI SUPABASE
  // ==========================================
  useEffect(() => {
    async function fetchNasabah() {
      setLoading(true);

      const { data, error } = await supabase
        .from('nasabah')
        .select('*')
        .order('kode_nasabah', { ascending: true });

      if (error) {
        console.error('Gagal mengambil data nasabah:', error);

        showFeedback(
          `Gagal mengambil data nasabah: ${error.message}`,
          'error',
        );

        setLoading(false);
        return;
      }

      const mappedData = (data || []).map(mapNasabahFromDB);

      setNasabahList(mappedData);
      setLoading(false);

      console.log('Data nasabah berhasil dimuat:', mappedData);
    }

    fetchNasabah();
  }, [setNasabahList]);

  // ==========================================
  // 2. PENCARIAN DAN FILTER
  // ==========================================
  const filteredNasabah = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return nasabahList.filter((item) => {
      const matchSearch =
        !keyword ||
        (item.nama || '').toLowerCase().includes(keyword) ||
        (item.id || '').toLowerCase().includes(keyword);

      const matchStatus =
        statusFilter === 'Semua' || item.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [nasabahList, searchQuery, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNasabah.length / ITEMS_PER_PAGE),
  );

  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;

  const paginatedNasabah = filteredNasabah.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const nextId = useMemo(
    () => generateNextId(nasabahList),
    [nasabahList],
  );

  const totalAktif = useMemo(
    () => nasabahList.filter((item) => item.status === 'Aktif').length,
    [nasabahList],
  );

  // ==========================================
  // 3. MODAL
  // ==========================================
  const handleOpenAdd = () => {
    setFormModal({
      isOpen: true,
      mode: 'add',
      data: null,
    });
  };

  const handleOpenEdit = (nasabah) => {
    setFormModal({
      isOpen: true,
      mode: 'edit',
      data: nasabah,
    });
  };

  const handleCloseForm = () => {
    setFormModal({
      isOpen: false,
      mode: 'add',
      data: null,
    });
  };

  // ==========================================
  // 4. TAMBAH DAN EDIT NASABAH
  // ==========================================
  const handleSubmitForm = async (formData) => {
    setSaving(true);

    try {
      if (formModal.mode === 'add') {
        const newKode = generateNextId(nasabahList);

        // Nama kolom disesuaikan dengan database Supabase
        const payload = {
          kode_nasabah: newKode,
          nama: formData.nama,
          alamat: formData.alamat,
          nomor_telepon: formData.telepon,
          tanggal_daftar: formData.tanggalBergabung,
          status: formData.status || 'Aktif',
        };

        const { data, error } = await supabase
          .from('nasabah')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;

        const newNasabah = mapNasabahFromDB(data);

        setNasabahList((prev) => [newNasabah, ...prev]);
        setCurrentPage(1);

        showFeedback(
          `Nasabah ${newNasabah.nama} (${newNasabah.id}) berhasil ditambahkan ke database.`,
        );

        console.log('Nasabah berhasil ditambahkan:', data);
      } else if (formModal.mode === 'edit' && formModal.data) {
        const targetNasabah = formModal.data;

        // Nama kolom disesuaikan dengan database Supabase
        const payload = {
          nama: formData.nama,
          alamat: formData.alamat,
          nomor_telepon: formData.telepon,
          tanggal_daftar: formData.tanggalBergabung,
          status: formData.status,
        };

        const { data, error } = await supabase
          .from('nasabah')
          .update(payload)
          .eq('id', targetNasabah.supabaseId)
          .select()
          .single();

        if (error) throw error;

        const updatedNasabah = mapNasabahFromDB(data);

        setNasabahList((prev) =>
          prev.map((item) =>
            item.supabaseId === targetNasabah.supabaseId
              ? { ...item, ...updatedNasabah }
              : item,
          ),
        );

        showFeedback(
          `Data nasabah ${updatedNasabah.nama} (${updatedNasabah.id}) berhasil diperbarui.`,
        );

        console.log('Nasabah berhasil diperbarui:', data);
      }

      handleCloseForm();
    } catch (error) {
      console.error('Gagal menyimpan nasabah:', error);

      showFeedback(
        `Gagal menyimpan data: ${error.message || 'Terjadi kesalahan.'}`,
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // 5. HAPUS NASABAH
  // ==========================================
  const handleConfirmDelete = async (nasabah) => {
    if (!nasabah?.supabaseId) {
      showFeedback('ID database nasabah tidak ditemukan.', 'error');
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase
        .from('nasabah')
        .delete()
        .eq('id', nasabah.supabaseId);

      if (error) throw error;

      setNasabahList((prev) =>
        prev.filter((item) => item.supabaseId !== nasabah.supabaseId),
      );

      setDeleteTarget(null);

      showFeedback(
        `Nasabah ${nasabah.nama} (${nasabah.id}) berhasil dihapus.`,
      );

      console.log('Nasabah berhasil dihapus:', nasabah);
    } catch (error) {
      console.error('Gagal menghapus nasabah:', error);

      showFeedback(
        `Gagal menghapus nasabah: ${error.message || 'Terjadi kesalahan.'}`,
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // 6. TAMPILAN
  // ==========================================
  return (
    <div className="space-y-6">
      {/* Header halaman */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Manajemen Data Nasabah
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Total {nasabahList.length} nasabah terdaftar ({totalAktif} aktif).
            Klik baris untuk melihat detail.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          disabled={loading || saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Tambah Nasabah
        </button>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle2
              className={`h-4 w-4 shrink-0 ${
                feedback.type === 'error'
                  ? 'text-rose-600'
                  : 'text-emerald-600'
              }`}
            />
            <span className="font-medium">{feedback.message}</span>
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

      {/* Search dan filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari berdasarkan nama atau ID nasabah (contoh: NSB001)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <Users className="hidden h-4 w-4 text-slate-400 sm:block" />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter status nasabah"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-44"
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

            <p className="mt-3 text-sm text-slate-500">
              Memuat data nasabah dari Supabase...
            </p>
          </div>
        </div>
      ) : (
        <NasabahTable
          data={paginatedNasabah}
          startIndex={startIndex}
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filteredNasabah.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
          onViewDetail={(nasabah) => setDetailNasabah(nasabah)}
          onEdit={handleOpenEdit}
          onDelete={(nasabah) => setDeleteTarget(nasabah)}
        />
      )}

      {/* Modal Tambah/Edit */}
      {formModal.isOpen && (
        <NasabahFormModal
          key={formModal.data?.id || 'add'}
          mode={formModal.mode}
          initialData={formModal.data}
          nextId={nextId}
          onClose={handleCloseForm}
          onSubmit={handleSubmitForm}
        />
      )}

      {/* Modal Detail */}
      <NasabahDetailModal
        nasabah={detailNasabah}
        onClose={() => setDetailNasabah(null)}
        onEdit={handleOpenEdit}
      />

      {/* Modal Hapus */}
      <DeleteConfirmModal
        nasabah={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Overlay ketika sedang menyimpan */}
      {saving && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/20 backdrop-blur-[1px]">
          <div className="rounded-xl bg-white px-6 py-4 shadow-lg">
            <p className="text-sm font-medium text-slate-700">
              Menyimpan data ke Supabase...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}