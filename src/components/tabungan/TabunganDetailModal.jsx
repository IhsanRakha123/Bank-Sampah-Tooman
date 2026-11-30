import { useMemo, useState } from 'react';
import { BookOpen, MapPin, Phone, ReceiptText, X } from 'lucide-react';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

function formatTanggal(dateStr) {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Modal detail tabungan nasabah beserta tabel mutasi ala buku tabungan.
 */
export default function TabunganDetailModal({
  nasabah,
  transaksiList,
  penarikanList = [],
  onClose,
  onSelectTransaksi,
  onSelectPenarikan,
}) {
  const [jenisFilter, setJenisFilter] = useState('Semua');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Susun mutasi berurutan secara kronologis (setoran + penarikan) dan hitung saldo berjalan
  const allMutasi = useMemo(() => {
    if (!nasabah) return [];

    const setoranRows = transaksiList
      .filter(
        (trx) =>
          trx.nasabahId === nasabah.id &&
          trx.status !== 'Gagal' &&
          trx.status !== 'Batal',
      )
      .map((trx) => ({
        ...trx,
        jenisTransaksi: 'Setoran',
        nominalMutasi: Number(trx.totalNilai) || 0,
      }));

    const penarikanRows = penarikanList
      .filter(
        (wd) =>
          wd.nasabahId === nasabah.id &&
          wd.status !== 'Gagal' &&
          wd.status !== 'Batal',
      )
      .map((wd) => ({
        ...wd,
        jenisTransaksi: 'Penarikan',
        nominalMutasi: Number(wd.nominal) || 0,
      }));

    const combined = [...setoranRows, ...penarikanRows];

    // Urutkan dari tanggal terlama ke terbaru, lalu berdasarkan ID transaksi
    const sorted = [...combined].sort((a, b) => {
      const dateCmp = String(a.tanggal).localeCompare(String(b.tanggal));
      if (dateCmp !== 0) return dateCmp;
      return String(a.id).localeCompare(String(b.id));
    });

    const rows = [];
    let runningSaldo = 0;

    for (const trx of sorted) {
      const isPenarikan = trx.jenisTransaksi === 'Penarikan';
      const nominal = trx.nominalMutasi;
      const debit = isPenarikan ? nominal : 0;
      const kredit = isPenarikan ? 0 : nominal;

      runningSaldo += kredit - debit;

      const ringkasanSampah =
        trx.items && trx.items.length > 0
          ? trx.items.map((i) => i.namaSampah).join(', ')
          : 'Setoran sampah';

      rows.push({
        id: trx.id,
        tanggal: trx.tanggal,
        keterangan: isPenarikan
          ? trx.keterangan || 'Penarikan saldo nasabah'
          : `Setoran: ${ringkasanSampah}`,
        jenisTransaksi: trx.jenisTransaksi,
        debit,
        kredit,
        saldoSetelah: runningSaldo,
        rawData: trx,
      });
    }

    return rows;
  }, [nasabah, transaksiList, penarikanList]);

  const filteredMutasi = useMemo(() => {
    return allMutasi.filter((row) => {
      const matchJenis =
        jenisFilter === 'Semua' || row.jenisTransaksi === jenisFilter;
      const matchStart = !startDate || row.tanggal >= startDate;
      const matchEnd = !endDate || row.tanggal <= endDate;
      return matchJenis && matchStart && matchEnd;
    });
  }, [allMutasi, jenisFilter, startDate, endDate]);

  if (!nasabah) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Buku Tabungan & Mutasi Nasabah
              </h2>
              <p className="text-xs text-slate-500">
                {nasabah.id} — {nasabah.nama}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            aria-label="Tutup detail tabungan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Isi Scrollable */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Info Nasabah & Ringkasan Saldo */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Profil Nasabah
              </p>
              <p className="mt-2 text-base font-bold text-slate-900">
                {nasabah.nama}
              </p>
              <p className="text-xs font-semibold text-emerald-700">
                {nasabah.id}
              </p>

              <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{nasabah.alamat}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>{nasabah.telepon}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="text-xs font-medium text-emerald-800">
                  Saldo Saat Ini
                </p>
                <p className="mt-2 text-lg font-bold text-emerald-700">
                  {formatRupiah(nasabah.saldo)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Total Setoran
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {formatRupiah(nasabah.totalSetoran)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Total Penarikan
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {formatRupiah(nasabah.totalPenarikan)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Jumlah Transaksi
                </p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {nasabah.jumlahTransaksi}
                </p>
              </div>
            </div>
          </div>

          {/* Filter Mutasi */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Jenis Transaksi
                </label>
                <select
                  value={jenisFilter}
                  onChange={(e) => setJenisFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-500"
                >
                  <option value="Semua">Semua Transaksi</option>
                  <option value="Setoran">Setoran</option>
                  <option value="Penarikan">Penarikan</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Dari Tanggal
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Sampai Tanggal
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {(jenisFilter !== 'Semua' || startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setJenisFilter('Semua');
                  setStartDate('');
                  setEndDate('');
                }}
                className="self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 sm:self-auto"
              >
                Reset Filter
              </button>
            )}
          </div>

          {/* Tabel Mutasi */}
          {filteredMutasi.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <ReceiptText className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-slate-900">
                Belum ada mutasi transaksi
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Mutasi tabungan akan muncul otomatis setelah nasabah melakukan setoran sampah.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full min-w-[780px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">No. Transaksi</th>
                    <th className="px-4 py-3">Keterangan</th>
                    <th className="px-4 py-3">Jenis</th>
                    <th className="px-4 py-3 text-right">Debit</th>
                    <th className="px-4 py-3 text-right">Kredit</th>
                    <th className="px-4 py-3 text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMutasi.map((row) => {
                    const isSetoran = row.jenisTransaksi === 'Setoran';
                    return (
                      <tr
                        key={row.id}
                        onClick={() => {
                          if (isSetoran) {
                            onSelectTransaksi(row.rawData);
                          } else if (onSelectPenarikan) {
                            onSelectPenarikan(row.rawData);
                          }
                        }}
                        title="Klik untuk melihat detail transaksi"
                        className="cursor-pointer transition-colors hover:bg-emerald-50/40"
                      >
                        <td className="px-4 py-3 text-slate-600">
                          {formatTanggal(row.tanggal)}
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                            {row.id}
                          </span>
                        </td>
                        <td className="max-w-[240px] truncate px-4 py-3 text-slate-700">
                          {row.keterangan}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                              isSetoran
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-amber-200 bg-amber-50 text-amber-700'
                            }`}
                          >
                            {row.jenisTransaksi}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {row.debit > 0 ? formatRupiah(row.debit) : 'Rp 0'}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-emerald-700">
                          {row.kredit > 0 ? formatRupiah(row.kredit) : 'Rp 0'}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">
                          {formatRupiah(row.saldoSetelah)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
          <p className="text-xs text-slate-500">
            Klik salah satu baris mutasi untuk melihat rincian nota transaksi.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-900"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
