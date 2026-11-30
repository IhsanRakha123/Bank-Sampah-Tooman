import { useMemo, useState } from 'react';
import { BarChart3, PieChart, Scale } from 'lucide-react';
import { formatRupiah, formatTanggal } from '../../utils/reportUtils';

const DONUT_COLORS = [
  '#059669', // emerald-600
  '#10b981', // emerald-500
  '#34d399', // emerald-400
  '#0d9488', // teal-600
  '#14b8a6', // teal-500
  '#64748b', // slate-500
  '#94a3b8', // slate-400
  '#cbd5e1', // slate-300
];

/**
 * Kumpulan visualisasi grafik SVG ringan berdasarkan data aktual periode aktif:
 * 1. Setoran vs Penarikan berdasarkan tanggal transaksi
 * 2. Donut Chart Komposisi Jenis Sampah (dikelompokkan per satuan agar persentase akurat ~100%)
 * 3. Bar Chart Total Berat per Jenis Sampah (dikelompokkan per satuan)
 */
export default function ReportCharts({
  filteredSetoran,
  filteredPenarikan,
  wasteReportData,
}) {
  const availableUnits = useMemo(() => {
    const units = Array.from(
      new Set(wasteReportData.map((item) => item.satuan || 'Kg')),
    );
    return units.length > 0 ? units : ['Kg'];
  }, [wasteReportData]);

  const [selectedUnit, setSelectedUnit] = useState('Kg');
  const activeUnit = availableUnits.includes(selectedUnit)
    ? selectedUnit
    : availableUnits[0];

  // 1. Kelompokkan Setoran vs Penarikan berdasarkan tanggal aktual
  const dateMap = new Map();
  for (const trx of filteredSetoran) {
    const curr = dateMap.get(trx.tanggal) || { setoran: 0, penarikan: 0 };
    curr.setoran += Number(trx.totalNilai) || 0;
    dateMap.set(trx.tanggal, curr);
  }
  for (const wd of filteredPenarikan) {
    const curr = dateMap.get(wd.tanggal) || { setoran: 0, penarikan: 0 };
    curr.penarikan += Number(wd.nominal) || 0;
    dateMap.set(wd.tanggal, curr);
  }

  const timeSeries = Array.from(dateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tanggal, vals]) => ({
      tanggal,
      setoran: vals.setoran,
      penarikan: vals.penarikan,
    }));

  const maxCashValue = Math.max(
    1,
    ...timeSeries.map((d) => Math.max(d.setoran, d.penarikan)),
  );

  // 2. Data untuk Donut Chart & Bar Chart berat jenis sampah khusus satuan aktif (tidak mencampur Kg & Liter)
  const unitWaste = wasteReportData
    .filter((item) => (item.satuan || 'Kg') === activeUnit)
    .sort((a, b) => b.totalBerat - a.totalBerat);

  const totalWasteWeight = unitWaste.reduce(
    (sum, item) => sum + item.totalBerat,
    0,
  );
  const maxWasteWeight = Math.max(
    1,
    ...unitWaste.map((item) => item.totalBerat),
  );

  // Hitung segmen donut SVG (radius 40, circumference ~ 251.33)
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = [];
  let accumulatedOffset = 0;

  unitWaste.forEach((item, idx) => {
    const fraction = totalWasteWeight > 0 ? item.totalBerat / totalWasteWeight : 0;
    const dashLength = fraction * circumference;
    donutSegments.push({
      ...item,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      percentage: Math.round(fraction * 100),
      dashArray: `${dashLength} ${circumference - dashLength}`,
      dashOffset: -accumulatedOffset,
    });
    accumulatedOffset += dashLength;
  });

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* Grafik 1: Setoran vs Penarikan */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Setoran vs Penarikan
              </h3>
              <p className="text-[11px] text-slate-500">
                Berdasarkan tanggal transaksi
              </p>
            </div>
          </div>
        </div>

        {timeSeries.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
            Belum ada data transaksi pada periode ini
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
                Setoran
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
                Penarikan
              </span>
            </div>

            <div className="flex h-44 items-end gap-2 overflow-x-auto border-b border-slate-100 pb-2 pt-4">
              {timeSeries.map((d) => {
                const hSetoran = Math.max(
                  d.setoran > 0 ? 8 : 0,
                  Math.round((d.setoran / maxCashValue) * 100),
                );
                const hPenarikan = Math.max(
                  d.penarikan > 0 ? 8 : 0,
                  Math.round((d.penarikan / maxCashValue) * 100),
                );

                return (
                  <div
                    key={d.tanggal}
                    className="flex min-w-[44px] flex-1 flex-col items-center gap-1.5"
                    title={`${formatTanggal(d.tanggal)}\nSetoran: ${formatRupiah(
                      d.setoran,
                    )}\nPenarikan: ${formatRupiah(d.penarikan)}`}
                  >
                    <div className="flex h-32 w-full items-end justify-center gap-1">
                      <div
                        className="w-3.5 rounded-t-md bg-emerald-600 transition-all"
                        style={{ height: `${hSetoran}%` }}
                      />
                      <div
                        className="w-3.5 rounded-t-md bg-amber-500 transition-all"
                        style={{ height: `${hPenarikan}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-500">
                      {d.tanggal.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grafik 2: Donut Chart Komposisi Jenis Sampah (per satuan) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <PieChart className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Komposisi Jenis Sampah
              </h3>
              <p className="text-[11px] text-slate-500">
                Proporsi berat satuan {activeUnit}
              </p>
            </div>
          </div>

          {availableUnits.length > 1 && (
            <div className="flex gap-1 print:hidden">
              {availableUnits.map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => setSelectedUnit(unit)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    activeUnit === unit
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {unit}
                </button>
              ))}
            </div>
          )}
        </div>

        {donutSegments.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
            Belum ada setoran sampah pada periode ini
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 100 100" className="-rotate-90 h-full w-full">
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.kodeSampah}
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="14"
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-medium text-slate-400">
                  Total
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {totalWasteWeight.toLocaleString('id-ID', {
                    maximumFractionDigits: 1,
                  })}{' '}
                  {activeUnit}
                </span>
              </div>
            </div>

            <div className="w-full space-y-1.5 overflow-y-auto pr-1 text-xs">
              {donutSegments.map((seg) => (
                <div
                  key={seg.kodeSampah}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate text-slate-700">{seg.nama}</span>
                  </div>
                  <span className="shrink-0 font-semibold text-slate-900">
                    {seg.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Grafik 3: Bar Chart Total Berat Sampah per Jenis (per satuan) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Berat per Jenis Sampah
              </h3>
              <p className="text-[11px] text-slate-500">
                Satuan {activeUnit} terbanyak pada periode ini
              </p>
            </div>
          </div>
        </div>

        {unitWaste.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
            Belum ada data berat sampah pada periode ini
          </div>
        ) : (
          <div className="space-y-3">
            {unitWaste.slice(0, 6).map((item) => {
              const pct = Math.max(
                6,
                Math.round((item.totalBerat / maxWasteWeight) * 100),
              );
              return (
                <div key={item.kodeSampah}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {item.nama}
                    </span>
                    <span className="font-semibold text-emerald-700">
                      {item.totalBerat.toLocaleString('id-ID', {
                        maximumFractionDigits: 2,
                      })}{' '}
                      {item.satuan}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
