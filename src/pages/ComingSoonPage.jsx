import { Construction } from 'lucide-react';

/**
 * Halaman sementara untuk menu yang akan dikerjakan pada tahap berikutnya.
 */
export default function ComingSoonPage({ title, onBackToDashboard }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <Construction className="h-7 w-7" />
        </div>

        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Halaman {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Modul ini akan dibangun pada tahap berikutnya bersama integrasi database Supabase.
        </p>

        <button
          type="button"
          onClick={onBackToDashboard}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Kembali ke Dashboard
        </button>
      </div>
    </div>
  );
}
