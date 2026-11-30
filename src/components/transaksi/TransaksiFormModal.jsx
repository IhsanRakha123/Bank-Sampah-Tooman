import { useMemo, useState } from 'react';
import { Plus, Search, UserCheck, X } from 'lucide-react';
import TransaksiItemForm from './TransaksiItemForm';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function createEmptyItem() {
  return {
    kodeSampah: '',
    namaSampah: '',
    satuan: '',
    hargaSatuan: 0,
    berat: '',
  };
}

/**
 * Modal form pencatatan transaksi setoran sampah baru.
 */
export default function TransaksiFormModal({
  nextId,
  nasabahList,
  sampahList,
  onClose,
  onSubmit,
}) {
  const [nasabahSearch, setNasabahSearch] = useState('');
  const [selectedNasabahId, setSelectedNasabahId] = useState('');
  const [items, setItems] = useState([createEmptyItem()]);
  const [tanggal, setTanggal] = useState(getTodayDate());
  const [petugas, setPetugas] = useState('Ratna Sari');
  const [catatan, setCatatan] = useState('');
  const [errors, setErrors] = useState({});

  const filteredNasabahOptions = useMemo(() => {
    const keyword = nasabahSearch.trim().toLowerCase();
    return nasabahList.filter((n) => {
      if (!keyword) return true;
      return (
        n.nama.toLowerCase().includes(keyword) ||
        n.id.toLowerCase().includes(keyword)
      );
    });
  }, [nasabahList, nasabahSearch]);

  const selectedNasabah = useMemo(
    () => nasabahList.find((n) => n.id === selectedNasabahId) || null,
    [nasabahList, selectedNasabahId],
  );

  // Perhitungan realtime total berat, jumlah jenis sampah, dan total nilai
  const summary = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const berat = Number(item.berat) || 0;
        const harga = Number(item.hargaSatuan) || 0;
        const subtotal = berat > 0 && harga >= 0 ? Math.round(berat * harga) : 0;

        return {
          totalBerat: acc.totalBerat + (berat > 0 ? berat : 0),
          totalNilai: acc.totalNilai + subtotal,
          jumlahJenis:
            acc.jumlahJenis + (item.kodeSampah ? 1 : 0),
        };
      },
      { totalBerat: 0, totalNilai: 0, jumlahJenis: 0 },
    );
  }, [items]);

  const handleChangeSampah = (index, kode) => {
    const found = sampahList.find((s) => s.kode === kode);
    setItems((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (!found) return createEmptyItem();
        return {
          ...row,
          kodeSampah: found.kode,
          namaSampah: found.nama,
          satuan: found.satuan,
          hargaSatuan: Number(found.harga) || 0,
        };
      }),
    );
    setErrors((prev) => ({ ...prev, itemErrors: undefined, general: '' }));
  };

  const handleChangeBerat = (index, value) => {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, berat: value } : row)),
    );
    setErrors((prev) => ({ ...prev, itemErrors: undefined, general: '' }));
  };

  const handleAddRow = () => {
    setItems((prev) => [...prev, createEmptyItem()]);
  };

  const handleRemoveRow = (index) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!selectedNasabah) {
      newErrors.nasabah = 'Nasabah wajib dipilih.';
    }

    if (!items || items.length === 0) {
      newErrors.general = 'Minimal satu jenis sampah harus ditambahkan.';
    }

    const itemErrors = items.map((row) => {
      const rowErr = {};
      const masterSampah = sampahList.find((s) => s.kode === row.kodeSampah);

      if (!row.kodeSampah || !masterSampah) {
        rowErr.kodeSampah = 'Jenis sampah wajib dipilih.';
      } else if (masterSampah.status !== 'Aktif') {
        rowErr.kodeSampah = 'Jenis sampah berstatus Nonaktif tidak dapat dipilih.';
      } else if (Number(row.hargaSatuan) < 0) {
        rowErr.kodeSampah = 'Harga tidak boleh negatif.';
      }

      const beratNum = Number(row.berat);
      if (!row.berat.toString().trim() || Number.isNaN(beratNum) || beratNum <= 0) {
        rowErr.berat = 'Berat/jumlah harus lebih dari 0.';
      }

      return rowErr;
    });

    const hasItemError = itemErrors.some((err) => Object.keys(err).length > 0);
    if (hasItemError) {
      newErrors.itemErrors = itemErrors;
    }

    if (
      newErrors.nasabah ||
      newErrors.general ||
      hasItemError
    ) {
      setErrors(newErrors);
      return;
    }

    // Buat snapshot detail item transaksi
    const snapshotItems = items.map((row) => {
      const beratNum = Number(row.berat);
      const hargaNum = Number(row.hargaSatuan);
      return {
        kodeSampah: row.kodeSampah,
        namaSampah: row.namaSampah,
        satuan: row.satuan,
        hargaSatuan: hargaNum,
        berat: beratNum,
        subtotal: Math.round(beratNum * hargaNum),
      };
    });

    const totalBerat = Number(
      snapshotItems.reduce((sum, r) => sum + r.berat, 0).toFixed(2),
    );
    const totalNilai = snapshotItems.reduce((sum, r) => sum + r.subtotal, 0);

    onSubmit({
      id: nextId,
      tanggal: tanggal || getTodayDate(),
      nasabahId: selectedNasabah.id,
      nasabahNama: selectedNasabah.nama,
      petugas: petugas.trim() || 'Pengurus',
      catatan: catatan.trim(),
      items: snapshotItems,
      totalBerat,
      totalNilai,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Transaksi Setoran Sampah Baru
            </h2>
            <p className="text-xs text-slate-500">
              Nomor Transaksi:{' '}
              <span className="font-semibold text-emerald-700">{nextId}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Isi Form Scrollable */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* 1. INFORMASI NASABAH */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              1. Informasi Nasabah
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={nasabahSearch}
                  onChange={(e) => setNasabahSearch(e.target.value)}
                  placeholder="Cari nama / ID nasabah..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <select
                  value={selectedNasabahId}
                  onChange={(e) => {
                    setSelectedNasabahId(e.target.value);
                    if (errors.nasabah) {
                      setErrors((prev) => ({ ...prev, nasabah: '' }));
                    }
                  }}
                  aria-label="Pilih Nasabah"
                  className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
                    errors.nasabah
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                      : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                  }`}
                >
                  <option value="">-- Pilih Nasabah --</option>
                  {filteredNasabahOptions.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.id} — {n.nama} ({n.status})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {errors.nasabah && (
              <p className="text-xs text-rose-600">{errors.nasabah}</p>
            )}

            {selectedNasabah && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <div className="text-xs">
                    <span className="font-bold text-slate-900">
                      {selectedNasabah.nama}
                    </span>{' '}
                    <span className="text-slate-500">
                      ({selectedNasabah.id})
                    </span>
                  </div>
                </div>
                <div className="text-xs">
                  <span className="text-slate-500">Saldo Saat Ini: </span>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(selectedNasabah.saldo || 0)}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* 2. DETAIL SAMPAH */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                2. Detail Setoran Sampah
              </h3>
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Jenis Sampah
              </button>
            </div>

            {errors.general && (
              <p className="text-xs text-rose-600">{errors.general}</p>
            )}

            <div className="space-y-3">
              {items.map((item, idx) => (
                <TransaksiItemForm
                  key={idx}
                  index={idx}
                  item={item}
                  sampahList={sampahList}
                  error={errors.itemErrors?.[idx]}
                  canRemove={items.length > 1}
                  onChangeSampah={handleChangeSampah}
                  onChangeBerat={handleChangeBerat}
                  onRemove={handleRemoveRow}
                />
              ))}
            </div>
          </section>

          {/* 3. RINGKASAN TRANSAKSI */}
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-emerald-800">
              3. Ringkasan Transaksi (Realtime)
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs text-slate-500">Total Jenis Sampah</p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {summary.jumlahJenis} jenis
                </p>
              </div>
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs text-slate-500">Total Berat / Jumlah</p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {summary.totalBerat.toLocaleString('id-ID', {
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
              <div className="rounded-xl bg-white p-3">
                <p className="text-xs text-slate-500">Total Nilai Setoran</p>
                <p className="mt-1 text-base font-bold text-emerald-700">
                  {formatRupiah(summary.totalNilai)}
                </p>
              </div>
            </div>
          </section>

          {/* 4. INFORMASI TAMBAHAN */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              4. Informasi Tambahan
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="trx-tanggal"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Tanggal Transaksi
                </label>
                <input
                  id="trx-tanggal"
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label
                  htmlFor="trx-petugas"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Nama Petugas / Pengurus
                </label>
                <input
                  id="trx-petugas"
                  type="text"
                  value={petugas}
                  onChange={(e) => setPetugas(e.target.value)}
                  placeholder="Nama pengurus"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="trx-catatan"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Catatan Transaksi (Opsional)
              </label>
              <textarea
                id="trx-catatan"
                rows={2}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Contoh: Sampah sudah dipilah dan dalam kondisi bersih."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </section>

          {/* 5. TOMBOL SIMPAN / BATAL */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Simpan Transaksi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
