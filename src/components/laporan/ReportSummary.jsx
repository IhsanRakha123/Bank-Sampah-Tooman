import {
  ArrowDownToLine,
  ArrowUpFromLine,
  FileBarChart2,
  Scale,
  Wallet,
} from 'lucide-react';
import { formatRupiah } from '../../utils/reportUtils';

/**
 * 5 kartu ringkasan statistik laporan sesuai periode yang dipilih
 * (kecuali Total Saldo Tabungan yang merupakan saldo terkini seluruh nasabah).
 * Berat sampah dikelompokkan berdasarkan satuan (Kg, Liter, Unit) agar tidak tercampur.
 */
export default function ReportSummary({
  totalSetoran,
  totalPenarikan,
  beratByUnit = {},
  jumlahTransaksi,
  totalSaldoTerkini,
  periodLabel,
}) {
  const totalKg = Number(beratByUnit.Kg || 0);
  const otherUnits = Object.entries(beratByUnit)
    .filter(([unit, val]) => unit !== 'Kg' && val > 0)
    .map(
      ([unit, val]) =>
        `${val.toLocaleString('id-ID', { maximumFractionDigits: 2 })} ${unit}`,
    );

  const beratSubtitle =
    otherUnits.length > 0
      ? `Satuan lain: ${otherUnits.join(', ')}`
      : 'Sampah (Kg) pada periode ini';

  const cards = [
    {
      id: 'sum-setoran',
      label: 'Total Setoran',
      value: formatRupiah(totalSetoran),
      subtitle: `Periode: ${periodLabel}`,
      icon: ArrowDownToLine,
    },
    {
      id: 'sum-penarikan',
      label: 'Total Penarikan',
      value: formatRupiah(totalPenarikan),
      subtitle: `Periode: ${periodLabel}`,
      icon: ArrowUpFromLine,
    },
    {
      id: 'sum-berat',
      label: 'Total Berat Sampah',
      value: `${totalKg.toLocaleString('id-ID', {
        maximumFractionDigits: 2,
      })} Kg`,
      subtitle: beratSubtitle,
      icon: Scale,
    },
    {
      id: 'sum-jumlah',
      label: 'Jumlah Transaksi',
      value: jumlahTransaksi,
      subtitle: 'Setoran & penarikan periode ini',
      icon: FileBarChart2,
    },
    {
      id: 'sum-saldo',
      label: 'Total Saldo Tabungan',
      value: formatRupiah(totalSaldoTerkini),
      subtitle: 'Saldo terkini real-time (tidak mengikuti periode)',
      icon: Wallet,
      highlight: true,
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className={`rounded-2xl border p-4 shadow-xs transition-colors ${
              card.highlight
                ? 'border-emerald-200 bg-emerald-50/60'
                : 'border-slate-200 bg-white hover:border-emerald-200'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {card.label}
                </p>
                <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100/80 text-emerald-700">
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 border-t border-slate-200/70 pt-2 text-[11px] text-slate-500">
              {card.subtitle}
            </p>
          </div>
        );
      })}
    </section>
  );
}
