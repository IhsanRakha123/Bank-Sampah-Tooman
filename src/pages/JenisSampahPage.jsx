
import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Filter,
  Plus,
  Search,
  X,
} from 'lucide-react';

import { supabase } from '../lib/supabase';
import JenisSampahDeleteModal from '../components/sampah/JenisSampahDeleteModal';
import JenisSampahFormModal from '../components/sampah/JenisSampahFormModal';
import JenisSampahStats from '../components/sampah/JenisSampahStats';
import JenisSampahTable from '../components/sampah/JenisSampahTable';
import { useBankSampah } from '../context/useBankSampah';
import { WASTE_CATEGORIES } from '../data/dummyData';

function mapSampahFromDB(row) {
  return {
    kode: row.kode_sampah,
    supabaseId: row.id,
    nama: row.nama,
    kategori: row.kategori,
    harga: Number(row.harga),
    satuan: row.satuan,
    status: row.status,
  };
}

/**
 * Menghasilkan kode jenis sampah otomatis berikutnya.
 * Contoh: S001, S002, S003.
 */
function generateNextKode(list) {
  const existingCodes = new Set(list.map((item) => item.kode));

  let maxNum = list.reduce((max, item) => {
    const match = /^S(\d+)$/.exec(item.kode);

    if (!match) return max;

    const num = Number.parseInt(match[1], 10);

    return num > max ? num : max;
  }, 0);

  let candidate = '';

  do {
    maxNum += 1;
    candidate = `S${String(maxNum).padStart(3, '0')}`;
  } while (existingCodes.has(candidate));

  return candidate;
}

export default function JenisSampahPage() {
  const { sampahList, setSampahList } = useBankSampah();

  const [searchQuery, setSearchQuery] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('Semua');
  const [statusFilter, setStatusFilter] = useState('Semua');

  const [formModal, setFormModal] = useState({
    isOpen: false,
    mode: 'add',
    data: null,
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Notifikasi otomatis hilang setelah 3,5 detik.
  useEffect(() => {
    if (!feedback) return;

    const timer = setTimeout(() => setFeedback(null), 3500);

    return () => clearTimeout(timer);
  }, [feedback]);

  // Mengambil data jenis sampah dari Supabase.
  useEffect(() => {
    async function fetchSampah() {
      setLoading(true);

      const { data, error } = await supabase
        .from('jenis_sampah')
        .select('*')
        .order('kode_sampah', { ascending: true });

      if (error) {
        console.error('Gagal mengambil jenis sampah:', error);

        setFeedback({
          message: `Gagal mengambil data: ${error.message}`,
          type: 'error',
        });

        setLoading(false);
        return;
      }

      const mappedData = (data || []).map(mapSampahFromDB);

      setSampahList(mappedData);
      setLoading(false);

      console.log('Data jenis sampah berhasil dimuat:', mappedData);
    }

    fetchSampah();
  }, [setSampahList]);

  // Pencarian dan filter.
  const filteredSampah = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return sampahList.filter((item) => {
      const matchSearch =
        !keyword ||
        (item.nama || '').toLowerCase().includes(keyword) ||
        (item.kode || '').toLowerCase().includes(keyword);

      const matchKategori =
        kategoriFilter === 'Semua' ||
        item.kategori === kategoriFilter;

      const matchStatus =
        statusFilter === 'Semua' ||
        item.status === statusFilter;

      return matchSearch && matchKategori && matchStatus;
    });
  }, [sampahList, searchQuery, kategoriFilter, statusFilter]);

  const nextKode = useMemo(
    () => generateNextKode(sampahList),
    [sampahList],
  );

  // Membuka modal tambah.
  const handleOpenAdd = () => {
    setFormModal({
      isOpen: true,
      mode: 'add',
      data: null,
    });
  };

  // Membuka modal edit.
  const handleOpenEdit = (item) => {
    setFormModal({
      isOpen: true,
      mode: 'edit',
      data: item,
    });
  };

  // Menutup modal form.
  const handleCloseForm = () => {
    setFormModal({
      isOpen: false,
      mode: 'add',
      data: null,
    });
  };

  // Tambah dan edit jenis sampah.
  const handleSubmitForm = async (formData) => {
    setSaving(true);

    try {
      if (formModal.mode === 'add') {
        const kodeBaru = generateNextKode(sampahList);

        const payload = {
          kode_sampah: kodeBaru,
          nama: formData.nama,
          kategori: formData.kategori,
          harga: Number(formData.harga),
          satuan: formData.satuan,
          status: formData.status || 'Aktif',
        };

        const { data, error } = await supabase
          .from('jenis_sampah')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;

        const newItem = mapSampahFromDB(data);

        setSampahList((prev) => [newItem, ...prev]);

        setFeedback({
          message: `Jenis sampah ${newItem.nama} (${newItem.kode}) berhasil ditambahkan.`,
          type: 'success',
        });

        console.log('Jenis sampah berhasil ditambahkan:', data);
      } else if (formModal.mode === 'edit' && formModal.data) {
        const target = formModal.data;

        const payload = {
          nama: formData.nama,
          kategori: formData.kategori,
          harga: Number(formData.harga),
          satuan: formData.satuan,
          status: formData.status,
        };

        const { data, error } = await supabase
          .from('jenis_sampah')
          .update(payload)
          .eq('id', target.supabaseId)
          .select()
          .single();

        if (error) throw error;

        const updatedItem = mapSampahFromDB(data);

        setSampahList((prev) =>
          prev.map((item) =>
            item.supabaseId === target.supabaseId
              ? updatedItem
              : item,
          ),
        );

        setFeedback({
          message: `Jenis sampah ${updatedItem.nama} berhasil diperbarui.`,
          type: 'success',
        });

        console.log('Jenis sampah berhasil diperbarui:', data);
      }

      handleCloseForm();
    } catch (error) {
      console.error('Gagal menyimpan jenis sampah:', error);

      setFeedback({
        message: `Gagal menyimpan data: ${error.message || 'Terjadi kesalahan.'}`,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  // Mengubah status aktif/nonaktif.
  const handleToggleStatus = async (item) => {
    const statusBaru =
      item.status === 'Aktif' ? 'Nonaktif' : 'Aktif';

    try {
      const { data, error } = await supabase
        .from('jenis_sampah')
        .update({ status: statusBaru })
        .eq('id', item.supabaseId)
        .select()
        .single();

      if (error) throw error;

      const updatedItem = mapSampahFromDB(data);

      setSampahList((prev) =>
        prev.map((row) =>
          row.supabaseId === item.supabaseId
            ? updatedItem
            : row,
        ),
      );

      setFeedback({
        message: `Status ${item.nama} berhasil diubah menjadi ${statusBaru}.`,
        type: 'success',
      });
    } catch (error) {
      console.error('Gagal mengubah status:', error);

      setFeedback({
        message: `Gagal mengubah status: ${error.message}`,
        type: 'error',
      });
    }
  };

  // Menghapus jenis sampah.
  const handleConfirmDelete = async (item) => {
    if (!item?.supabaseId) {
      setFeedback({
        message: 'ID database jenis sampah tidak ditemukan.',
        type: 'error',
      });
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase
        .from('jenis_sampah')
        .delete()
        .eq('id', item.supabaseId);

      if (error) throw error;

      setSampahList((prev) =>
        prev.filter(
          (row) => row.supabaseId !== item.supabaseId,
        ),
      );

      setDeleteTarget(null);

      setFeedback({
        message: `Jenis sampah ${item.nama} (${item.kode}) berhasil dihapus.`,
        type: 'success',
      });

      console.log('Jenis sampah berhasil dihapus:', item);
    } catch (error) {
      console.error('Gagal menghapus jenis sampah:', error);

      setFeedback({
        message: `Gagal menghapus data: ${error.message}`,
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Manajemen Jenis Sampah
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Kelola daftar jenis sampah, kategori, satuan, dan harga beli per satuan.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          disabled={loading || saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Tambah Jenis Sampah
        </button>
      </div>

      {/* Statistik */}
      <JenisSampahStats items={sampahList} />

      {/* Notifikasi */}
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

      {/* Pencarian dan Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari berdasarkan nama atau kode sampah (contoh: S001)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Filter className="hidden h-4 w-4 text-slate-400 sm:block" />

            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              aria-label="Filter kategori sampah"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-44"
            >
              <option value="Semua">Semua Kategori</option>

              {WASTE_CATEGORIES.map((kat) => (
                <option key={kat} value={kat}>
                  {kat}
                </option>
              ))}
            </select>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status jenis sampah"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-40"
          >
            <option value="Semua">Semua Status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </div>
      </div>

      {/* Tabel Jenis Sampah */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-emerald-100 border-t-emerald-600" />

            <p className="mt-3 text-sm text-slate-500">
              Memuat data jenis sampah dari Supabase...
            </p>
          </div>
        </div>
      ) : (
        <JenisSampahTable
          data={filteredSampah}
          onToggleStatus={handleToggleStatus}
          onEdit={handleOpenEdit}
          onDelete={(item) => setDeleteTarget(item)}
        />
      )}

      {/* Modal Tambah/Edit */}
      {formModal.isOpen && (
        <JenisSampahFormModal
          key={formModal.data?.kode || 'add'}
          mode={formModal.mode}
          initialData={formModal.data}
          nextKode={nextKode}
          onClose={handleCloseForm}
          onSubmit={handleSubmitForm}
        />
      )}

      {/* Modal Konfirmasi Hapus */}
      <JenisSampahDeleteModal
        item={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Overlay saat menyimpan */}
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
