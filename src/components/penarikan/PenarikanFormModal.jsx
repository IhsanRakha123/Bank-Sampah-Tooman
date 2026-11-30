import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Search, UserCheck, X } from 'lucide-react';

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

/**
 * Modal form penarikan saldo nasabah dengan validasi saldo dan langkah konfirmasi.
 */
export default function PenarikanFormModal({
  nextId,
  nasabahList,
  onClose,
  onSubmit,
}) {
  const [nasabahSearch, setNasabahSearch] = useState('');
  const [selectedNasabahId, setSelectedNasabahId] = useState('');
  const [nominal, setNominal] = useState('');
  const [tanggal, setTanggal] = useState(getTodayDate());
  const [keterangan, setKeterangan] = useState('');
  const [petugas, setPetugas] = useState('Ratna Sari');
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);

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

  const saldoSaatIni = Number(selectedNasabah?.saldo || 0);
  const nominalNum = Number(nominal) || 0;
  const sisaSaldoPreview = Math.max(0, saldoSaatIni - nominalNum);

  const validateForm = () => {
    const newErrors = {};

    if (!selectedNasabah) {
      newErrors.nasabah = 'Nasabah wajib dipilih.';
    }

    if (!nominal.toString().trim() || Number.isNaN(Number(nominal)) || nominalNum <= 0) {
      newErrors.nominal = 'Nominal penarikan harus lebih besar dari 0.';
    } else if (selectedNasabah && nominalNum > saldoSaatIni) {
      newErrors.nominal = `Saldo tidak mencukupi. Saldo tersedia ${formatRupiah(
        saldoSaatIni,
      )}, tidak dapat menarik ${formatRupiah(nominalNum)}.`;
    }

    if (!tanggal) {
      newErrors.tanggal = 'Tanggal penarikan wajib diisi.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRequestConfirm = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setConfirming(true);
  };

  const handleConfirmSubmit = () => {
    if (!validateForm() || !selectedNasabah) {
      setConfirming(false);
      return;
    }

    const roundedNominal = Math.round(nominalNum);
    onSubmit({
      id: nextId,
      tanggal,
      nasabahId: selectedNasabah.id,
      nasabahNama: selectedNasabah.nama,
      nominal: roundedNominal,
      saldoSebelum: saldoSaatIni,
      saldoSetelah: saldoSaatIni - roundedNominal,
      keterangan: keterangan.trim(),
      petugas: petugas.trim() || 'Pengurus',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {confirming ? 'Konfirmasi Penarikan Saldo' : 'Penarikan Saldo Baru'}
            </h2>
            <p className="text-xs text-slate-500">
              ID Penarikan:{' '}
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

        {confirming && selectedNasabah ? (
          /* Dialog Konfirmasi Sebelum Simpan */
          <div className="space-y-5 p-6">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div className="text-sm text-emerald-900">
                <p className="font-semibold">
                  Pastikan data penarikan berikut sudah benar:
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  Saldo nasabah akan langsung berkurang dan tercatat sebagai transaksi debit di buku mutasi.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Nasabah</span>
                <span className="font-bold text-slate-900">
                  {selectedNasabah.nama} ({selectedNasabah.id})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span className="font-medium text-slate-800">{tanggal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Saldo Sebelumnya</span>
                <span className="font-medium text-slate-800">
                  {formatRupiah(saldoSaatIni)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nominal Penarikan</span>
                <span className="font-bold text-rose-600">
                  - {formatRupiah(nominalNum)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5">
                <span className="font-semibold text-slate-700">
                  Saldo Setelah Penarikan
                </span>
                <span className="font-bold text-emerald-700">
                  {formatRupiah(sisaSaldoPreview)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Kembali Ubah
              </button>
              <button
                type="button"
                onClick={handleConfirmSubmit}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Ya, Proses Penarikan
              </button>
            </div>
          </div>
        ) : (
          /* Form Input Penarikan */
          <form onSubmit={handleRequestConfirm} className="space-y-4 p-6">
            {/* Cari & Pilih Nasabah */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-700">
                Pilih Nasabah <span className="text-rose-500">*</span>
              </label>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={nasabahSearch}
                  onChange={(e) => setNasabahSearch(e.target.value)}
                  placeholder="Cari nama atau ID nasabah..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <select
                value={selectedNasabahId}
                onChange={(e) => {
                  setSelectedNasabahId(e.target.value);
                  setErrors((prev) => ({ ...prev, nasabah: '', nominal: '' }));
                }}
                aria-label="Pilih Nasabah"
                className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 ${
                  errors.nasabah
                    ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                    : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                }`}
              >
                <option value="">-- Pilih Nasabah --</option>
                {filteredNasabahOptions.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.id} — {n.nama} (Saldo: {formatRupiah(n.saldo || 0)})
                  </option>
                ))}
              </select>

              {errors.nasabah && (
                <p className="text-xs text-rose-600">{errors.nasabah}</p>
              )}
            </div>

            {/* Info Nasabah & Saldo Terpilih */}
            {selectedNasabah && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <div>
                    <span className="font-bold text-slate-900">
                      {selectedNasabah.nama}
                    </span>{' '}
                    <span className="text-slate-500">
                      ({selectedNasabah.id})
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-600">Saldo Saat Ini: </span>
                  <span className="font-bold text-emerald-700">
                    {formatRupiah(saldoSaatIni)}
                  </span>
                </div>
              </div>
            )}

            {/* Nominal & Tanggal */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wd-nominal"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Nominal Penarikan (Rp) <span className="text-rose-500">*</span>
                </label>
                <input
                  id="wd-nominal"
                  type="number"
                  min="1"
                  step="1"
                  value={nominal}
                  onChange={(e) => {
                    setNominal(e.target.value);
                    if (errors.nominal) {
                      setErrors((prev) => ({ ...prev, nominal: '' }));
                    }
                  }}
                  placeholder="Contoh: 20000"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 ${
                    errors.nominal
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                      : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="wd-tanggal"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Tanggal Penarikan <span className="text-rose-500">*</span>
                </label>
                <input
                  id="wd-tanggal"
                  type="date"
                  value={tanggal}
                  onChange={(e) => {
                    setTanggal(e.target.value);
                    if (errors.tanggal) {
                      setErrors((prev) => ({ ...prev, tanggal: '' }));
                    }
                  }}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:ring-2 ${
                    errors.tanggal
                      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-100'
                      : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-100'
                  }`}
                />
                {errors.tanggal && (
                  <p className="mt-1 text-xs text-rose-600">{errors.tanggal}</p>
                )}
              </div>
            </div>

            {errors.nominal && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errors.nominal}</span>
              </div>
            )}

            {/* Petugas & Keterangan */}
            <div>
              <label
                htmlFor="wd-petugas"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Nama Petugas / Pengurus
              </label>
              <input
                id="wd-petugas"
                type="text"
                value={petugas}
                onChange={(e) => setPetugas(e.target.value)}
                placeholder="Nama pengurus"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label
                htmlFor="wd-keterangan"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Keterangan (Opsional)
              </label>
              <textarea
                id="wd-keterangan"
                rows={2}
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Contoh: Penarikan tunai di loket bank sampah"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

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
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                Lanjutkan Penarikan
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
