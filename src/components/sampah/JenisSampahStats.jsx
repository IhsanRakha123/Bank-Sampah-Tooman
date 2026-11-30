import { Banknote, CheckCircle, Layers, Recycle } from 'lucide-react';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

/**
 * Kartu ringkasan statistik untuk halaman Manajemen Jenis Sampah.
 */
export default function JenisSampahStats({ items }) {
  const totalJenis = items.length;
  const totalAktif = items.filter((item) => item.status === 'Aktif').length;
  const jumlahKategori = new Set(items.map((item) => item.kategori)).size;
  const rataRataHarga =
    totalJenis > 0
      ? Math.round(
          items.reduce((sum, item) => sum + Number(item.harga || 0), 0) /
            totalJenis,
        )
      : 0;

  const cards = [
    {
      id: 'total-jenis',
      label: 'Total Jenis Sampah',
      value: totalJenis,
      subtitle: 'Terdaftar di katalog',
      icon: Recycle,
    },
    {
      id: 'jenis-aktif',
      label: 'Jenis Sampah Aktif',
      value: totalAktif,
      subtitle: `${totalJenis - totalAktif} nonaktif`,
      icon: CheckCircle,
    },
    {
      id: 'jumlah-kategori',
      label: 'Jumlah Kategori',
      value: jumlahKategori,
      subtitle: 'Kategori sampah aktif',
      icon: Layers,
    },
    {
      id: 'rata-harga',
      label: 'Rata-rata Harga',
      value: formatRupiah(rataRataHarga),
      subtitle: 'Per satuan sampah',
      icon: Banknote,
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
