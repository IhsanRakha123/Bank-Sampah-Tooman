
import { Award, Recycle } from 'lucide-react';

const CATEGORY_COLORS = {
  Plastik: 'bg-emerald-600',
  Kertas: 'bg-emerald-400',
  Logam: 'bg-teal-500',
  Kaca: 'bg-cyan-500',
  Limbah: 'bg-amber-500',
  Lainnya: 'bg-slate-400',
};

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export default function WasteCompositionCard({
  transaksiList = [],
  sampahList = [],
  nasabahTeraktif = 'Belum ada setoran bulan ini',
}) {
  // Mengelompokkan berat sampah berdasarkan kategori.
  const categoryMap = {};

  transaksiList.forEach((trx) => {
    (trx.items || []).forEach((item) => {
      // Grafik komposisi hanya menggunakan satuan Kg.
      if (String(item.satuan || '').trim().toLowerCase() !== 'kg') return;

      const jenisSampah = sampahList.find(
        (sampah) =>
          sampah.kode === item.kodeSampah ||
          sampah.nama === item.namaSampah
      );

      const kategori = jenisSampah?.kategori || 'Lainnya';
      const berat = Number(item.berat || 0);

      categoryMap[kategori] = (categoryMap[kategori] || 0) + berat;
    });
  });

  const totalKg = Object.values(categoryMap).reduce(
    (total, berat) => total + berat,
    0
  );

  const composition = Object.entries(categoryMap)
    .map(([kategori, beratKg]) => ({
      kategori,
      beratKg,
      persentase: totalKg > 0 ? (beratKg / totalKg) * 100 : 0,
      barColor: CATEGORY_COLORS[kategori] || CATEGORY_COLORS.Lainnya,
    }))
    .sort((a, b) => b.beratKg - a.beratKg);

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
          <Recycle className="h-4 w-4" />
        </div>

        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Komposisi Sampah
          </h2>

          <p className="text-xs text-slate-500">
            Distribusi kategori bulan ini
          </p>
        </div>
      </div>

      {/* Progress bar kategori */}
      <div className="space-y-4">
        {composition.length > 0 ? (
          composition.map((item) => (
            <div key={item.kategori}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700">
                  {item.kategori}
                </span>

                <span className="font-semibold text-slate-900">
                  {formatNumber(item.beratKg)} kg (
                  {formatNumber(item.persentase)}%)
                </span>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${item.barColor}`}
                  style={{
                    width: `${item.persentase}%`,
                  }}
                />
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-xl bg-slate-50 px-4 py-8 text-center">
            <Recycle className="mx-auto h-8 w-8 text-slate-300" />

            <p className="mt-2 text-xs text-slate-500">
              Belum ada data sampah bulan ini.
            </p>
          </div>
        )}
      </div>

      {/* Ringkasan aktual */}
      <div className="mt-auto space-y-2.5 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
        <div className="flex items-start gap-2.5">
          <Recycle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              Total Sampah Bulan Ini
            </p>

            <p className="text-xs text-emerald-700">
              {formatNumber(totalKg)} kg
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 border-t border-emerald-100 pt-2.5">
          <Award className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
              Nasabah Teraktif
            </p>

            <p className="text-xs text-emerald-700">
              {nasabahTeraktif}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
