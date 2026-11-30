import { useEffect, useState } from 'react';
import AdminLayout from './components/layout/AdminLayout';
import { BankSampahProvider } from './context/BankSampahContext';
import { NAV_ITEMS } from './data/dummyData';
import ComingSoonPage from './pages/ComingSoonPage';
import DashboardPage from './pages/DashboardPage';
import JenisSampahPage from './pages/JenisSampahPage';
import NasabahPage from './pages/NasabahPage';
import PenarikanPage from './pages/PenarikanPage';
import ReportsPage from './pages/ReportsPage';
import TabunganPage from './pages/TabunganPage';
import TransaksiPage from './pages/TransaksiPage';
import LoginPage from './pages/LoginPage';
import { supabase } from './lib/supabase';

export default function App() {
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [session, setSession] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);

  // Memeriksa apakah admin sudah login
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      setCheckingSession(false);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('Gagal memeriksa sesi:', error.message);
      }

      setSession(data.session);
      setCheckingSession(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeMenu);
  const pageTitle = currentNav ? currentNav.label : 'Dashboard';

  const renderPage = () => {
    if (activeMenu === 'dashboard') {
      return <DashboardPage />;
    }

    if (activeMenu === 'nasabah') {
      return <NasabahPage />;
    }

    if (activeMenu === 'jenis-sampah') {
      return <JenisSampahPage />;
    }

    if (activeMenu === 'setoran') {
      return <TransaksiPage />;
    }

    if (activeMenu === 'tabungan') {
      return <TabunganPage />;
    }

    if (activeMenu === 'penarikan') {
      return <PenarikanPage />;
    }

    if (activeMenu === 'laporan') {
      return <ReportsPage />;
    }

    return (
      <ComingSoonPage
        title={pageTitle}
        onBackToDashboard={() => setActiveMenu('dashboard')}
      />
    );
  };

  // Tampilan ketika sedang memeriksa sesi login
  if (checkingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Memeriksa sesi login...</p>
      </div>
    );
  }

  // Jika belum login, tampilkan halaman login
  if (!session) {
    return <LoginPage onLoginSuccess={setSession} />;
  }

  // Jika sudah login, tampilkan aplikasi admin
  return (
    <BankSampahProvider>
      <AdminLayout
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        pageTitle={pageTitle}
      >
        {renderPage()}
      </AdminLayout>
    </BankSampahProvider>
  );
}