import { ArrowDownToLine, Banknote, UserCheck, Wallet } from 'lucide-react';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

/**
 * Kartu ringkasan statistik untuk halaman Tabungan Nasabah.
 */
export default function TabunganStats({ nasabahTabunganList, validTransaksiCount }) {
  const totalSaldo = nasabahTabunganList.reduce(
    (sum, n) => sum + Number(n.saldo || 0),
    0,
  );
  const totalSetoran = nasabahTabunganList.reduce(
    (sum, n) => sum + Number(n.totalSetoran || 0),
    0,
  );
  const nasabahBerSaldo = nasabahTabunganList.filter(
    (n) => Number(n.saldo || 0) > 0,
  ).length;

  const cards = [
    {
      id: 'total-saldo',
      label: 'Total Saldo Nasabah',
      value: formatRupiah(totalSaldo),
      subtitle: 'Akumulasi saldo aktif',
      icon: Wallet,
    },
    {
      id: 'total-setoran',
      label: 'Total Uang Setoran',
      value: formatRupiah(totalSetoran),
      subtitle: 'Dari transaksi setoran',
      icon: Banknote,
    },
    {
      id: 'nasabah-bersaldo',
      label: 'Nasabah Memiliki Saldo',
      value: nasabahBerSaldo,
      subtitle: `Dari ${nasabahTabunganList.length} nasabah`,
      icon: UserCheck,
    },
    {
      id: 'total-transaksi-setoran',
      label: 'Total Transaksi Setoran',
      value: validTransaksiCount,
      subtitle: 'Transaksi setoran berhasil',
      icon: ArrowDownToLine,
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-emerald-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
              {card.subtitle}
            </p>
          </div>
        );
      })}
    </section>
  );
}
