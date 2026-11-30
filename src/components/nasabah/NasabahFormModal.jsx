import { useState } from 'react';
import { X } from 'lucide-react';

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Modal form untuk menambah atau mengedit data nasabah.
 */
export default function NasabahFormModal({
  mode,
  initialData,
  nextId,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() =>
    mode === 'edit' && initialData
      ? {
          nama: initialData.nama || '',
          alamat: initialData.alamat || '',
          telepon: initialData.telepon || '',
          tanggalBergabung: initialData.tanggalBergabung || getTodayDate(),
          status: initialData.status || 'Aktif',
        }
      : {
          nama: '',
          alamat: '',
          telepon: '',
          tanggalBergabung: getTodayDate(),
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
      newErrors.nama = 'Nama lengkap wajib diisi.';
    }
    if (!form.alamat.trim()) {
      newErrors.alamat = 'Alamat wajib diisi.';
    }
    if (!form.telepon.trim()) {
      newErrors.telepon = 'Nomor telepon wajib diisi.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmit({
      nama: form.nama.trim(),
      alamat: form.alamat.trim(),
      telepon: form.telepon.trim(),
      tanggalBergabung: form.tanggalBergabung || getTodayDate(),
      status: form.status,
    });
  };

  const displayId = mode === 'edit' && initialData ? initialData.id : nextId;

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
              {mode === 'edit' ? 'Edit Data Nasabah' : 'Tambah Nasabah Baru'}
            </h2>
            <p className="text-xs text-slate-500">
              ID Nasabah: <span className="font-semibold text-emerald-700">{displayId}</span>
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
              htmlFor="nama"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Nama Lengkap <span className="text-rose-500">*</span>
            </label>
            <input
              id="nama"
              name="nama"
              type="text"
              value={form.nama}
              onChange={handleChange}
              placeholder="Contoh: Siti Aminah"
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

          <div>
            <label
              htmlFor="alamat"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Alamat <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="alamat"
              name="alamat"
              rows={2}
              value={form.alamat}
              onChange={handleChange}
              placeholder="Contoh: Jl. Melati No. 12, RT 02/RW 01"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
                errors.alamat
                  ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                  : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
              }`}
            />
            {errors.alamat && (
              <p className="mt-1 text-xs text-rose-600">{errors.alamat}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="telepon"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Nomor Telepon <span className="text-rose-500">*</span>
              </label>
              <input
                id="telepon"
                name="telepon"
                type="tel"
                value={form.telepon}
                onChange={handleChange}
                placeholder="081234567890"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:ring-2 ${
                  errors.telepon
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                }`}
              />
              {errors.telepon && (
                <p className="mt-1 text-xs text-rose-600">{errors.telepon}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="tanggalBergabung"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Tanggal Bergabung
              </label>
              <input
                id="tanggalBergabung"
                name="tanggalBergabung"
                type="date"
                value={form.tanggalBergabung}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {mode === 'edit' && (
            <div>
              <label
                htmlFor="status"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Status Nasabah
              </label>
              <select
                id="status"
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
          )}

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
              {mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Nasabah'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
