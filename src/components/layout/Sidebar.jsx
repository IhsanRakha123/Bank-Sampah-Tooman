import {
  ArrowDownToLine,
  ArrowUpFromLine,
  FileBarChart2,
  LayoutDashboard,
  Leaf,
  Recycle,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { NAV_ITEMS } from '../../data/dummyData';

const ICON_MAP = {
  LayoutDashboard,
  Users,
  Recycle,
  ArrowDownToLine,
  Wallet,
  ArrowUpFromLine,
  FileBarChart2,
};

/**
 * Sidebar navigasi utama untuk dashboard pengurus Bank Sampah.
 * Responsif: tampil tetap di layar besar (lg+), dan berupa drawer di mobile.
 */
export default function Sidebar({ activeMenu, onSelectMenu, isOpen, onClose }) {
  return (
    <>
      {/* Backdrop gelap untuk tampilan mobile saat sidebar terbuka */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-in-out print:hidden lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo & Nama Aplikasi */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900">
                Tooman
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Daftar Menu Navigasi */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Menu Utama
          </p>
          {NAV_ITEMS.map((item) => {
            const IconComponent = ICON_MAP[item.icon] || LayoutDashboard;
            const isActive = activeMenu === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectMenu(item.id);
                  onClose();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                  isActive
                    ? 'bg-emerald-50 font-semibold text-emerald-700'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <IconComponent
                  className={`h-5 w-5 shrink-0 ${
                    isActive ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Catatan Tahap Pengembangan */}
        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl bg-emerald-50/80 p-3.5">
            <p className="text-xs font-semibold text-emerald-800">
              Tahap 1 — UI Dashboard
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-emerald-700">
              Menggunakan data dummy. Integrasi Supabase akan ditambahkan di tahap berikutnya.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
