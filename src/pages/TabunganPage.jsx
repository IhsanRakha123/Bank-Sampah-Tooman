import { useMemo, useState } from 'react';
import { Calendar, Search, Wallet, X } from 'lucide-react';
import PenarikanDetailModal from '../components/penarikan/PenarikanDetailModal';
import TabunganDetailModal from '../components/tabungan/TabunganDetailModal';
import TabunganStats from '../components/tabungan/TabunganStats';
import TabunganTable from '../components/tabungan/TabunganTable';
import TransaksiDetailModal from '../components/transaksi/TransaksiDetailModal';
import { useBankSampah } from '../context/useBankSampah';

const ITEMS_PER_PAGE = 5;

/**
 * Halaman Tabungan Nasabah: menampilkan saldo terhitung dari transaksi setoran & penarikan,
 * filter saldo & periode, serta buku mutasi per nasabah.
 */
export default function TabunganPage() {
  const { nasabahList, transaksiList, penarikanList } = useBankSampah();

  const [searchQuery, setSearchQuery] = useState('');
  const [saldoFilter, setSaldoFilter] = useState('Semua');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [selectedNasabahId, setSelectedNasabahId] = useState(null);
  const [selectedTransaksi, setSelectedTransaksi] = useState(null);
  const [selectedPenarikan, setSelectedPenarikan] = useState(null);

  // Transaksi setoran valid sesuai filter periode
  const periodValidTransaksi = useMemo(() => {
    return transaksiList.filter((trx) => {
      if (trx.status === 'Gagal' || trx.status === 'Batal') return false;
      const matchStart = !startDate || trx.tanggal >= startDate;
      const matchEnd = !endDate || trx.tanggal <= endDate;
      return matchStart && matchEnd;
    });
  }, [transaksiList, startDate, endDate]);

  // Transaksi penarikan valid sesuai filter periode
  const periodValidPenarikan = useMemo(() => {
    return penarikanList.filter((wd) => {
      if (wd.status === 'Gagal' || wd.status === 'Batal') return false;
      const matchStart = !startDate || wd.tanggal >= startDate;
      const matchEnd = !endDate || wd.tanggal <= endDate;
      return matchStart && matchEnd;
    });
  }, [penarikanList, startDate, endDate]);

  // Hitung saldo, setoran, dan penarikan per nasabah sesuai periode
  const nasabahTabunganList = useMemo(() => {
    if (!startDate && !endDate) {
      return nasabahList;
    }

    const statsMap = new Map();
    for (const trx of periodValidTransaksi) {
      const curr = statsMap.get(trx.nasabahId) || {
        totalSetoran: 0,
        totalPenarikan: 0,
        jumlahTransaksi: 0,
      };
      curr.totalSetoran += Number(trx.totalNilai) || 0;
      curr.jumlahTransaksi += 1;
      statsMap.set(trx.nasabahId, curr);
    }

    for (const wd of periodValidPenarikan) {
      const curr = statsMap.get(wd.nasabahId) || {
        totalSetoran: 0,
        totalPenarikan: 0,
        jumlahTransaksi: 0,
      };
      curr.totalPenarikan += Number(wd.nominal) || 0;
      curr.jumlahTransaksi += 1;
      statsMap.set(wd.nasabahId, curr);
    }

    return nasabahList.map((nsb) => {
      const st = statsMap.get(nsb.id) || {
        totalSetoran: 0,
        totalPenarikan: 0,
        jumlahTransaksi: 0,
      };
      return {
        ...nsb,
        totalSetoran: st.totalSetoran,
        totalPenarikan: st.totalPenarikan,
        jumlahTransaksi: st.jumlahTransaksi,
        saldo: st.totalSetoran - st.totalPenarikan,
      };
    });
  }, [
    nasabahList,
    periodValidTransaksi,
    periodValidPenarikan,
    startDate,
    endDate,
  ]);

  // Filter pencarian nama/ID & filter saldo
  const filteredNasabah = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return nasabahTabunganList.filter((nsb) => {
      const matchSearch =
        !keyword ||
        nsb.nama.toLowerCase().includes(keyword) ||
        nsb.id.toLowerCase().includes(keyword);

      const saldo = Number(nsb.saldo || 0);
      const matchSaldo =
        saldoFilter === 'Semua' ||
        (saldoFilter === 'AdaSaldo' && saldo > 0) ||
        (saldoFilter === 'Kosong' && saldo <= 0);

      return matchSearch && matchSaldo;
    });
  }, [nasabahTabunganList, searchQuery, saldoFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredNasabah.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedNasabah = filteredNasabah.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  // Selalu ambil data nasabah terbaru (termasuk saldo keseluruhan) untuk modal detail
  const selectedNasabah = useMemo(
    () => nasabahList.find((n) => n.id === selectedNasabahId) || null,
    [nasabahList, selectedNasabahId],
  );

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
          Tabungan Nasabah
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Pantau saldo tabungan setiap nasabah yang dihitung otomatis dari transaksi setoran dan lihat buku mutasi.
        </p>
      </div>

      {/* Kartu Statistik */}
      <TabunganStats
        nasabahTabunganList={nasabahTabunganList}
        validTransaksiCount={periodValidTransaksi.length}
      />

      {/* Bar Pencarian, Filter Saldo, & Filter Periode */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari nama nasabah atau ID nasabah (contoh: NSB001)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <Wallet className="hidden h-4 w-4 text-slate-400 sm:block" />
            <select
              value={saldoFilter}
              onChange={(e) => {
                setSaldoFilter(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter saldo nasabah"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 sm:w-52"
            >
              <option value="Semua">Semua Saldo</option>
              <option value="AdaSaldo">Memiliki Saldo (&gt; Rp 0)</option>
              <option value="Kosong">Saldo Kosong (Rp 0)</option>
            </select>
          </div>
        </div>

        {/* Filter Periode */}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-600">
            <Calendar className="h-4 w-4 text-emerald-600" />
            <span>Periode Setoran:</span>
          </div>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Tanggal mulai periode"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
          />
          <span className="text-slate-400">s/d</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Tanggal akhir periode"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
          />

          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
                setCurrentPage(1);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-600 transition-colors hover:bg-slate-200"
            >
              <X className="h-3.5 w-3.5" />
              Reset Periode
            </button>
          )}
        </div>
      </div>

      {/* Tabel Tabungan Nasabah */}
      <TabunganTable
        data={paginatedNasabah}
        startIndex={startIndex}
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filteredNasabah.length}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={setCurrentPage}
        onSelectNasabah={(nsb) => setSelectedNasabahId(nsb.id)}
      />

      {/* Modal Detail Tabungan & Buku Mutasi */}
      {selectedNasabah && (
        <TabunganDetailModal
          nasabah={selectedNasabah}
          transaksiList={transaksiList}
          penarikanList={penarikanList}
          onClose={() => setSelectedNasabahId(null)}
          onSelectTransaksi={(trx) => setSelectedTransaksi(trx)}
          onSelectPenarikan={(wd) => setSelectedPenarikan(wd)}
        />
      )}

      {/* Modal Detail Transaksi (saat baris mutasi setoran diklik) */}
      <TransaksiDetailModal
        transaksi={selectedTransaksi}
        onClose={() => setSelectedTransaksi(null)}
      />

      {/* Modal Detail Penarikan (saat baris mutasi penarikan diklik) */}
      <PenarikanDetailModal
        penarikan={selectedPenarikan}
        onClose={() => setSelectedPenarikan(null)}
      />
    </div>
  );
}
