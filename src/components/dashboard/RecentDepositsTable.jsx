
import { ArrowDownToLine } from 'lucide-react';

function formatRupiah(nominal) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(nominal || 0);
}

function formatTanggal(tanggal) {
  if (!tanggal) return '-';

  return new Date(`${tanggal}T00:00:00`).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatItems(items = []) {
  if (!items.length) return '-';

  const names = items.map((item) => item.namaSampah);

  if (names.length <= 2) {
    return names.join(', ');
  }

  return `${names.slice(0, 2).join(', ')} +${names.length - 2} lainnya`;
}

function formatBerat(items = []) {
  const unitMap = {};

  items.forEach((item) => {
    const unit = item.satuan || 'Unit';

    unitMap[unit] = (unitMap[unit] || 0) + Number(item.berat || 0);
  });

  return Object.entries(unitMap)
    .map(([unit, amount]) => {
      return `${new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 2,
      }).format(amount)} ${unit}`;
    })
    .join(', ');
}

function getStatusStyle(status) {
  if (status === 'Selesai') {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }

  if (status === 'Batal' || status === 'Gagal') {
    return 'border-red-200 bg-red-50 text-red-700';
  }

  return 'border-amber-200 bg-amber-50 text-amber-700';
}

export default function RecentDepositsTable({ transaksiList = [] }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <ArrowDownToLine className="h-4 w-4" />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Setoran Sampah Terbaru
            </h2>

            <p className="text-xs text-slate-500">
              5 transaksi penimbangan terakhir
            </p>
          </div>
        </div>

        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
          Data Aktual
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-5 py-3">Nasabah</th>
              <th className="px-4 py-3">Jenis Sampah</th>
              <th className="px-4 py-3">Berat</th>
              <th className="px-4 py-3">Nominal</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {transaksiList.length > 0 ? (
              transaksiList.map((trx) => {
                const status = trx.status || 'Selesai';

                return (
                  <tr
                    key={trx.supabaseId || trx.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-800">
                        {trx.nasabahNama || '-'}
                      </p>

                      <p className="text-xs text-slate-400">
                        {trx.id} • {formatTanggal(trx.tanggal)}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 text-slate-600">
                      {formatItems(trx.items)}
                    </td>

                    <td className="px-4 py-3.5 font-medium text-slate-700">
                      {formatBerat(trx.items)}
                    </td>

                    <td className="px-4 py-3.5 font-semibold text-emerald-700">
                      {formatRupiah(trx.totalNilai)}
                    </td>

                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${getStatusStyle(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-12 text-center text-sm text-slate-400"
                >
                  Belum ada transaksi setoran.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
