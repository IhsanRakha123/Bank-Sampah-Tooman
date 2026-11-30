import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  INITIAL_JENIS_SAMPAH,
  INITIAL_NASABAH,
} from '../data/dummyData';
import { BankSampahContext } from './useBankSampah';

const STORAGE_KEYS = {
  nasabah: 'sim_bank_sampah_nasabah_v1',
  sampah: 'sim_bank_sampah_jenis_v1',
};

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);

    if (!raw) return fallback;

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

// =========================================================
// FETCH TRANSAKSI SETORAN DARI SUPABASE
// =========================================================

async function fetchTransaksiFromSupabase(
  nasabahList,
  sampahList,
) {
  const { data: transaksiData, error: transaksiError } =
    await supabase
      .from('transaksi_setoran')
      .select('*')
      .order('created_at', { ascending: false });

  if (transaksiError) throw transaksiError;

  if (!transaksiData || transaksiData.length === 0) {
    return [];
  }

  const transaksiIds = transaksiData.map((trx) => trx.id);

  const { data: detailData, error: detailError } =
    await supabase
      .from('detail_setoran')
      .select('*')
      .in('transaksi_id', transaksiIds);

  if (detailError) throw detailError;

  const detailByTransaksi = new Map();

  for (const detail of detailData || []) {
    const current =
      detailByTransaksi.get(detail.transaksi_id) || [];

    const jenisSampah = sampahList.find(
      (s) => s.supabaseId === detail.jenis_sampah_id,
    );

    current.push({
      id: detail.id,
      kodeSampah:
        detail.kode_sampah_snapshot ||
        jenisSampah?.kode ||
        '-',
      namaSampah:
        detail.nama_sampah_snapshot ||
        jenisSampah?.nama ||
        'Jenis sampah',
      satuan:
        detail.satuan_snapshot ||
        jenisSampah?.satuan ||
        'kg',
      hargaSatuan: Number(detail.harga_snapshot) || 0,
      berat: Number(detail.berat) || 0,
      subtotal: Number(detail.subtotal) || 0,
    });

    detailByTransaksi.set(detail.transaksi_id, current);
  }

  return transaksiData.map((trx) => {
    const nasabah = nasabahList.find(
      (n) => n.supabaseId === trx.nasabah_id,
    );

    const items = detailByTransaksi.get(trx.id) || [];

    const totalBerat = items.reduce(
      (total, item) => total + Number(item.berat || 0),
      0,
    );

    return {
      supabaseId: trx.id,
      id: trx.nomor_transaksi,
      nasabahId: nasabah?.id || trx.nasabah_id,
      nasabahNama: nasabah?.nama || 'Nasabah',
      tanggal: trx.tanggal,
      petugas: trx.petugas || 'Pengurus',
      catatan: trx.keterangan || '',
      items,
      totalBerat,
      totalNilai: Number(trx.total_nilai) || 0,
      status: trx.status,
      cancelledAt: trx.cancelled_at,
      cancelledReason: trx.cancelled_reason,
    };
  });
}

// =========================================================
// FETCH PENARIKAN DARI SUPABASE
// =========================================================

async function fetchPenarikanFromSupabase(nasabahList) {
  const { data, error } = await supabase
    .from('penarikan')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data || []).map((wd) => {
    const nasabah = nasabahList.find(
      (n) => n.supabaseId === wd.nasabah_id,
    );

    return {
      supabaseId: wd.id,
      id: wd.nomor_penarikan,
      nasabahId: nasabah?.id || wd.nasabah_id,
      nasabahNama: nasabah?.nama || 'Nasabah',
      tanggal: wd.tanggal,
      nominal: Number(wd.jumlah) || 0,
      saldoSebelum: Number(wd.saldo_sebelum) || 0,
      saldoSetelah: Number(wd.saldo_setelah) || 0,
      keterangan: wd.keterangan || '',
      petugas: wd.petugas || 'Pengurus',
      status: wd.status,
      cancelledAt: wd.cancelled_at,
      cancelledReason: wd.cancelled_reason,
    };
  });
}

// =========================================================
// BANK SAMPAH PROVIDER
// =========================================================

export function BankSampahProvider({ children }) {
  const [rawNasabahList, setRawNasabahList] = useState(() =>
    loadFromStorage(STORAGE_KEYS.nasabah, INITIAL_NASABAH),
  );

  const [sampahList, setSampahList] = useState(() =>
    loadFromStorage(STORAGE_KEYS.sampah, INITIAL_JENIS_SAMPAH),
  );

  const [transaksiList, setTransaksiList] = useState([]);
  const [penarikanList, setPenarikanList] = useState([]);

  const [isLoadingTransaksi, setIsLoadingTransaksi] =
    useState(true);

  const [isLoadingPenarikan, setIsLoadingPenarikan] =
    useState(true);

  // =========================================================
  // LOAD TRANSAKSI
  // =========================================================

  const loadTransaksi = async () => {
    const data = await fetchTransaksiFromSupabase(
      rawNasabahList,
      sampahList,
    );

    setTransaksiList(data);
    return data;
  };

  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      setIsLoadingTransaksi(true);

      try {
        const data = await fetchTransaksiFromSupabase(
          rawNasabahList,
          sampahList,
        );

        if (isMounted) {
          setTransaksiList(data);
        }
      } catch (error) {
        console.error(
          'Gagal memuat transaksi:',
          error.message,
        );
      } finally {
        if (isMounted) {
          setIsLoadingTransaksi(false);
        }
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [rawNasabahList, sampahList]);

  // =========================================================
  // LOAD PENARIKAN
  // =========================================================

  const loadPenarikan = async () => {
    const data = await fetchPenarikanFromSupabase(
      rawNasabahList,
    );

    setPenarikanList(data);
    return data;
  };

  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      setIsLoadingPenarikan(true);

      try {
        const data = await fetchPenarikanFromSupabase(
          rawNasabahList,
        );

        if (isMounted) {
          setPenarikanList(data);
        }
      } catch (error) {
        console.error(
          'Gagal memuat penarikan:',
          error.message,
        );
      } finally {
        if (isMounted) {
          setIsLoadingPenarikan(false);
        }
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [rawNasabahList]);

  // =========================================================
  // SIMPAN NASABAH KE LOCAL STORAGE
  // =========================================================

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.nasabah,
        JSON.stringify(rawNasabahList),
      );
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, [rawNasabahList]);

  // =========================================================
  // SIMPAN JENIS SAMPAH KE LOCAL STORAGE
  // =========================================================

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.sampah,
        JSON.stringify(sampahList),
      );
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, [sampahList]);

  // =========================================================
  // HITUNG SALDO NASABAH
  // =========================================================

  const nasabahList = useMemo(() => {
    const statsByNasabah = new Map();

    // Hitung setoran berhasil
    for (const trx of transaksiList) {
      if (trx.status !== 'Selesai') continue;

      const current =
        statsByNasabah.get(trx.nasabahId) || {
          totalSetoran: 0,
          totalPenarikan: 0,
          jumlahTransaksi: 0,
        };

      current.totalSetoran +=
        Number(trx.totalNilai) || 0;

      current.jumlahTransaksi += 1;

      statsByNasabah.set(trx.nasabahId, current);
    }

    // Hitung penarikan berhasil
    for (const wd of penarikanList) {
      if (wd.status !== 'Selesai') continue;

      const current =
        statsByNasabah.get(wd.nasabahId) || {
          totalSetoran: 0,
          totalPenarikan: 0,
          jumlahTransaksi: 0,
        };

      current.totalPenarikan +=
        Number(wd.nominal) || 0;

      current.jumlahTransaksi += 1;

      statsByNasabah.set(wd.nasabahId, current);
    }

    return rawNasabahList.map((nsb) => {
      const stats =
        statsByNasabah.get(nsb.id) || {
          totalSetoran: 0,
          totalPenarikan: 0,
          jumlahTransaksi: 0,
        };

      return {
        ...nsb,
        totalSetoran: stats.totalSetoran,
        totalPenarikan: stats.totalPenarikan,
        jumlahTransaksi: stats.jumlahTransaksi,
        saldo:
          stats.totalSetoran - stats.totalPenarikan,
      };
    });
  }, [
    rawNasabahList,
    transaksiList,
    penarikanList,
  ]);

  // =========================================================
  // TAMBAH TRANSAKSI SETORAN
  // =========================================================

  const addTransaksi = async (newTransaksi) => {
    const nasabah = rawNasabahList.find(
      (n) => n.id === newTransaksi.nasabahId,
    );

    const nasabahUUID = nasabah?.supabaseId;

    if (!nasabahUUID) {
      throw new Error(
        'ID nasabah Supabase tidak ditemukan. Refresh halaman dan coba kembali.',
      );
    }

    const detailPayload = newTransaksi.items.map((item) => {
      const jenisSampah = sampahList.find(
        (s) => s.kode === item.kodeSampah,
      );

      if (!jenisSampah?.supabaseId) {
        throw new Error(
          `ID Supabase untuk jenis sampah "${item.namaSampah}" tidak ditemukan.`,
        );
      }

      return {
        jenis_sampah_id: jenisSampah.supabaseId,
        kode_sampah_snapshot: item.kodeSampah,
        nama_sampah_snapshot: item.namaSampah,
        satuan_snapshot: item.satuan,
        harga_snapshot: Number(item.hargaSatuan) || 0,
        berat: Number(item.berat) || 0,
      };
    });

    const transaksiPayload = {
      nomor_transaksi: newTransaksi.id,
      nasabah_id: nasabahUUID,
      tanggal: newTransaksi.tanggal,
      petugas: newTransaksi.petugas || 'Pengurus',
      keterangan: newTransaksi.catatan || '',
    };

    const { data, error } = await supabase.rpc(
      'simpan_transaksi_setoran',
      {
        p_transaksi: transaksiPayload,
        p_detail: detailPayload,
      },
    );

    if (error) {
      console.error('Gagal menyimpan setoran:', error);
      throw new Error(error.message);
    }

    await loadTransaksi();

    return data;
  };

  // =========================================================
  // TAMBAH PENARIKAN KE SUPABASE
  // =========================================================

  const addPenarikan = async (newPenarikan) => {
    const nasabah = rawNasabahList.find(
      (n) => n.id === newPenarikan.nasabahId,
    );

    const nasabahUUID = nasabah?.supabaseId;

    if (!nasabahUUID) {
      throw new Error(
        'ID nasabah Supabase tidak ditemukan. Refresh halaman dan coba kembali.',
      );
    }

    const nominal = Number(
      newPenarikan.nominal ?? newPenarikan.jumlah,
    );

    if (!Number.isFinite(nominal) || nominal <= 0) {
      throw new Error(
        'Nominal penarikan harus lebih besar dari 0.',
      );
    }

    const payload = {
      p_nomor_penarikan: newPenarikan.id,
      p_nasabah_id: nasabahUUID,
      p_tanggal: newPenarikan.tanggal,
      p_jumlah: nominal,
      p_keterangan: newPenarikan.keterangan || '',
      p_petugas: newPenarikan.petugas || 'Pengurus',
    };

    const { data, error } = await supabase.rpc(
      'simpan_penarikan',
      payload,
    );

    if (error) {
      console.error('Gagal menyimpan penarikan:', error);
      throw new Error(error.message);
    }

    // Refresh data penarikan dan transaksi.
    await Promise.all([
      loadPenarikan(),
      loadTransaksi(),
    ]);

    return data;
  };

  // =========================================================
  // CONTEXT PROVIDER
  // =========================================================

  return (
    <BankSampahContext.Provider
      value={{
        nasabahList,
        setNasabahList: setRawNasabahList,

        sampahList,
        setSampahList,

        transaksiList,
        setTransaksiList,
        addTransaksi,
        loadTransaksi,
        isLoadingTransaksi,

        penarikanList,
        setPenarikanList,
        addPenarikan,
        loadPenarikan,
        isLoadingPenarikan,
      }}
    >
      {children}
    </BankSampahContext.Provider>
  );
}
