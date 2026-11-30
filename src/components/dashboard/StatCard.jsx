import { Banknote, Scale, TrendingDown, TrendingUp, Users, Wallet } from 'lucide-react';

const STAT_ICON_MAP = {
  Users,
  Scale,
  Wallet,
  Banknote,
};

/**
 * Kartu ringkasan statistik untuk halaman Dashboard.
 */
export default function StatCard({ title, value, subtitle, trend, icon }) {
  const IconComponent = STAT_ICON_MAP[icon] || Users;
  const isPositive = trend?.startsWith('+');

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-emerald-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <IconComponent className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">{subtitle}</span>

        {trend && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              isPositive
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {trend}
          </span>
        )}
      </div>
    </div>
  );
}
