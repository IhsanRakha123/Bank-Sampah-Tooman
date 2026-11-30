import { ArrowDownToLine, Banknote, CalendarCheck, Scale } from 'lucide-react';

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
 * Kartu statistik ringkasan untuk halaman Transaksi Setoran Sampah.
 */
export default function TransaksiStats({ transaksiList }) {
  const totalTransaksi = transaksiList.length;
  const totalNilai = transaksiList.reduce(
    (sum, trx) => sum + Number(trx.totalNilai || 0),
    0,
  );
  const totalBerat = transaksiList.reduce(
    (sum, trx) => sum + Number(trx.totalBerat || 0),
    0,
  );

  const today = getTodayDate();
  const transaksiHariIni = transaksiList.filter(
    (trx) => trx.tanggal === today,
  ).length;

  const cards = [
    {
      id: 'total-transaksi',
      label: 'Total Transaksi',
      value: totalTransaksi,
      subtitle: 'Semua setoran tercatat',
      icon: ArrowDownToLine,
    },
    {
      id: 'total-nilai',
      label: 'Total Nilai Setoran',
      value: formatRupiah(totalNilai),
      subtitle: 'Akumulasi nilai transaksi',
      icon: Banknote,
    },
    {
      id: 'total-berat',
      label: 'Total Berat Sampah',
      value: `${totalBerat.toLocaleString('id-ID', {
        maximumFractionDigits: 2,
      })} kg`,
      subtitle: 'Total sampah terkumpul',
      icon: Scale,
    },
    {
      id: 'transaksi-hari-ini',
      label: 'Transaksi Hari Ini',
      value: transaksiHariIni,
      subtitle: 'Setoran tanggal hari ini',
      icon: CalendarCheck,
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
