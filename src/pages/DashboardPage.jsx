
import { useMemo } from 'react';
import { useBankSampah } from '../context/useBankSampah';

import RecentDepositsTable from '../components/dashboard/RecentDepositsTable';
import StatCard from '../components/dashboard/StatCard';
import WasteCompositionCard from '../components/dashboard/WasteCompositionCard';

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value || 0);
}

function formatNumber(value, maximumFractionDigits = 2) {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits,
  }).format(value || 0);
}

function getCurrentMonthRange() {
  const now = new Date();

  return {
    year: now.getFullYear(),
    month: now.getMonth(),
  };
}

function isCurrentMonth(dateString, year, month) {
  if (!dateString) return false;

  const date = new Date(`${dateString}T00:00:00`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month
  );
}

function isValidTransaction(transaction) {
  return !['Batal', 'Gagal'].includes(transaction.status);
}

function isCompleted(transaction) {
  return transaction.status === 'Selesai';
}

export default function DashboardPage() {
  const {
    nasabahList,
    sampahList,
    transaksiList,
    penarikanList,
  } = useBankSampah();

  const { year, month } = getCurrentMonthRange();

  const currentMonthName = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month, 1));

  const dashboardData = useMemo(() => {
    const validTransactions = transaksiList.filter(isValidTransaction);

    const completedTransactions = validTransactions.filter(isCompleted);

    const currentMonthTransactions = completedTransactions.filter((trx) =>
      isCurrentMonth(trx.tanggal, year, month)
    );

    const completedWithdrawals = penarikanList.filter(
      (withdrawal) => withdrawal.status === 'Selesai'
    );

    const currentMonthWithdrawals = completedWithdrawals.filter(
      (withdrawal) =>
        isCurrentMonth(withdrawal.tanggal, year, month)
    );

    // Total berat sampah dengan satuan Kg.
    const totalKg = completedTransactions.reduce((total, trx) => {
      const itemKg = (trx.items || []).reduce((sum, item) => {
        if (item.satuan !== 'Kg') return sum;

        return sum + Number(item.berat || 0);
      }, 0);

      return total + itemKg;
    }, 0);

    // Total saldo seluruh nasabah.
    const totalSaldo = nasabahList.reduce((total, nasabah) => {
      return total + Number(nasabah.saldo || 0);
    }, 0);

    // Total nominal penarikan pada bulan berjalan.
    const totalPenarikanBulanIni = currentMonthWithdrawals.reduce(
      (total, withdrawal) => total + Number(withdrawal.nominal || 0),
      0
    );

    // Jumlah transaksi setoran selesai bulan berjalan.
    const jumlahSetoranBulanIni = currentMonthTransactions.length;

    // Berat setoran per nasabah bulan berjalan.
    const customerWeightMap = {};

    currentMonthTransactions.forEach((trx) => {
      const customerId = trx.nasabahId;

      if (!customerId) return;

      const beratKg = (trx.items || []).reduce((sum, item) => {
        if (item.satuan !== 'Kg') return sum;

        return sum + Number(item.berat || 0);
      }, 0);

      customerWeightMap[customerId] =
        (customerWeightMap[customerId] || 0) + beratKg;
    });

    const nasabahTeraktif = Object.entries(customerWeightMap)
      .sort((a, b) => b[1] - a[1])[0];

    let nasabahTeraktifText = 'Belum ada setoran bulan ini';

    if (nasabahTeraktif) {
      const nasabah = nasabahList.find(
        (item) => item.id === nasabahTeraktif[0]
      );

      if (nasabah) {
        nasabahTeraktifText = `${nasabah.nama} (${formatNumber(
          nasabahTeraktif[1]
        )} kg)`;
      }
    }

    // Transaksi terbaru, diurutkan berdasarkan tanggal.
    const recentTransactions = [...validTransactions]
      .sort((a, b) => {
        return new Date(b.tanggal) - new Date(a.tanggal);
      })
      .slice(0, 5);

    return {
      totalNasabah: nasabahList.length,
      totalKg,
      totalSaldo,
      totalPenarikanBulanIni,
      jumlahPenarikanBulanIni: currentMonthWithdrawals.length,
      jumlahSetoranBulanIni,
      recentTransactions,
      nasabahTeraktifText,
      currentMonthTransactions,
    };
  }, [
    nasabahList,
    transaksiList,
    penarikanList,
    year,
    month,
  ]);

  return (
    <div className="space-y-6">
      {/* Banner Sambutan */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white shadow-sm">
        <div className="relative z-10">
          <h2 className="text-xl font-bold">
            Selamat Datang di Sistem Manajemen Bank Sampah Tooman
          </h2>

          <p className="mt-1 text-sm text-emerald-50">
            Kelola transaksi, tabungan, dan aktivitas bank sampah
            dengan mudah melalui dashboard.
          </p>

          <div className="mt-4 inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium">
            Periode: {currentMonthName}
          </div>
        </div>

        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 right-20 h-40 w-40 rounded-full bg-white/10" />
      </div>

      {/* Statistik Aktual */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Nasabah"
          value={formatNumber(dashboardData.totalNasabah, 0)}
          subtitle="Nasabah terdaftar"
          icon="Users"
        />

        <StatCard
          title="Sampah Terkumpul"
          value={`${formatNumber(dashboardData.totalKg)} kg`}
          subtitle="Akumulasi setoran selesai"
          icon="Scale"
        />

        <StatCard
          title="Total Tabungan Nasabah"
          value={formatRupiah(dashboardData.totalSaldo)}
          subtitle="Saldo seluruh nasabah"
          icon="Wallet"
        />

        <StatCard
          title="Penarikan Bulan Ini"
          value={formatRupiah(dashboardData.totalPenarikanBulanIni)}
          subtitle={`${dashboardData.jumlahPenarikanBulanIni} transaksi selesai`}
          icon="Banknote"
        />
      </section>

      {/* Konten Dashboard */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentDepositsTable
            transaksiList={dashboardData.recentTransactions}
          />
        </div>

        <div>
          <WasteCompositionCard
            transaksiList={dashboardData.currentMonthTransactions}
            sampahList={sampahList}
            nasabahTeraktif={dashboardData.nasabahTeraktifText}
          />
        </div>
      </section>
    </div>
  );
}
