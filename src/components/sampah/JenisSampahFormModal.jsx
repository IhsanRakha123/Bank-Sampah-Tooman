import { useState } from 'react';
import { X } from 'lucide-react';
import { WASTE_CATEGORIES, WASTE_UNITS } from '../../data/dummyData';

/**
 * Modal form untuk menambah atau mengedit data jenis sampah.
 */
export default function JenisSampahFormModal({
  mode,
  initialData,
  nextKode,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() =>
    mode === 'edit' && initialData
      ? {
          nama: initialData.nama || '',
          kategori: initialData.kategori || '',
          harga: String(initialData.harga ?? ''),
          satuan: initialData.satuan || '',
          status: initialData.status || 'Aktif',
        }
      : {
          nama: '',
          kategori: '',
          harga: '',
          satuan: '',
          status: 'Aktif',
        },
  );
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!form.nama.trim()) {
      newErrors.nama = 'Nama jenis sampah wajib diisi.';
    }
    if (!form.kategori) {
      newErrors.kategori = 'Kategori wajib dipilih.';
    }

    const parsedHarga = Number(form.harga);
    if (!form.harga.toString().trim() || Number.isNaN(parsedHarga) || parsedHarga <= 0) {
      newErrors.harga = 'Harga harus berupa angka positif lebih dari 0.';
    }

    if (!form.satuan) {
      newErrors.satuan = 'Satuan wajib dipilih.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmit({
      nama: form.nama.trim(),
      kategori: form.kategori,
      harga: Math.round(parsedHarga),
      satuan: form.satuan,
      status: form.status,
    });
  };

  const displayKode = mode === 'edit' && initialData ? initialData.kode : nextKode;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {mode === 'edit' ? 'Edit Jenis Sampah' : 'Tambah Jenis Sampah'}
            </h2>
            <p className="text-xs text-slate-500">
              Kode Sampah:{' '}
              <span className="font-semibold text-emerald-700">
                {displayKode}
              </span>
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor="nama-sampah"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Nama Jenis Sampah <span className="text-rose-500">*</span>
            </label>
            <input
              id="nama-sampah"
              name="nama"
              type="text"
              value={form.nama}
              onChange={handleChange}
              placeholder="Contoh: Botol PET"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
                errors.nama
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                  : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
              }`}
            />
            {errors.nama && (
              <p className="mt-1 text-xs text-rose-600">{errors.nama}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="kategori-sampah"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Kategori <span className="text-rose-500">*</span>
              </label>
              <select
                id="kategori-sampah"
                name="kategori"
                value={form.kategori}
                onChange={handleChange}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
                  errors.kategori
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                }`}
              >
                <option value="">-- Pilih Kategori --</option>
                {WASTE_CATEGORIES.map((kat) => (
                  <option key={kat} value={kat}>
                    {kat}
                  </option>
                ))}
              </select>
              {errors.kategori && (
                <p className="mt-1 text-xs text-rose-600">{errors.kategori}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="satuan-sampah"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Satuan <span className="text-rose-500">*</span>
              </label>
              <select
                id="satuan-sampah"
                name="satuan"
                value={form.satuan}
                onChange={handleChange}
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
                  errors.satuan
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                }`}
              >
                <option value="">-- Pilih Satuan --</option>
                {WASTE_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
              {errors.satuan && (
                <p className="mt-1 text-xs text-rose-600">{errors.satuan}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="harga-sampah"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Harga per Satuan (Rp) <span className="text-rose-500">*</span>
              </label>
              <input
                id="harga-sampah"
                name="harga"
                type="number"
                min="1"
                step="1"
                value={form.harga}
                onChange={handleChange}
                placeholder="Contoh: 3500"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
                  errors.harga
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                }`}
              />
              {errors.harga && (
                <p className="mt-1 text-xs text-rose-600">{errors.harga}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="status-sampah"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Status
              </label>
              <select
                id="status-sampah"
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              {mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Jenis Sampah'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
