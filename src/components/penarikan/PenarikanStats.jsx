import { ArrowUpFromLine, Banknote, CalendarCheck, Users } from 'lucide-react';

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
 * Kartu statistik ringkasan untuk halaman Penarikan Saldo.
 */
export default function PenarikanStats({ penarikanList }) {
  const totalNominal = penarikanList.reduce(
    (sum, wd) => sum + Number(wd.nominal || 0),
    0,
  );
  const jumlahTransaksi = penarikanList.length;
  const jumlahNasabah = new Set(penarikanList.map((wd) => wd.nasabahId)).size;

  const today = getTodayDate();
  const penarikanHariIni = penarikanList.filter((wd) => wd.tanggal === today);
  const nominalHariIni = penarikanHariIni.reduce(
    (sum, wd) => sum + Number(wd.nominal || 0),
    0,
  );

  const cards = [
    {
      id: 'total-nominal',
      label: 'Total Nominal Penarikan',
      value: formatRupiah(totalNominal),
      subtitle: 'Akumulasi penarikan disetujui',
      icon: Banknote,
    },
    {
      id: 'jumlah-penarikan',
      label: 'Jumlah Transaksi Penarikan',
      value: jumlahTransaksi,
      subtitle: 'Total transaksi tercatat',
      icon: ArrowUpFromLine,
    },
    {
      id: 'nasabah-penarik',
      label: 'Nasabah Melakukan Penarikan',
      value: jumlahNasabah,
      subtitle: 'Nasabah unik penarik saldo',
      icon: Users,
    },
    {
      id: 'penarikan-hari-ini',
      label: 'Total Penarikan Hari Ini',
      value: formatRupiah(nominalHariIni),
      subtitle: `${penarikanHariIni.length} transaksi hari ini`,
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
