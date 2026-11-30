
import { useState } from 'react';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { supabase } from '../../lib/supabase';

/**
 * Kerangka utama (Admin Layout).
 */
export default function AdminLayout({
  activeMenu,
  onSelectMenu,
  pageTitle,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Logout menggunakan Supabase Auth
  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('Gagal logout:', error.message);
      alert('Gagal logout: ' + error.message);
      return;
    }

    // App.jsx otomatis menampilkan LoginPage
    // setelah session berubah menjadi null.
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={onSelectMenu}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar
          pageTitle={pageTitle}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 print:p-0 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
