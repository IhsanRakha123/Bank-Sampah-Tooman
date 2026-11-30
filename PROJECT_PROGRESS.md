# Progress Proyek — SIM Bank Sampah

Dokumen ini mencatat kondisi aktual proyek **Sistem Informasi Manajemen (SIM) Bank Sampah** berdasarkan kode yang saat ini ada di repositori.

---

## 1. Teknologi yang Digunakan

- **Frontend Framework:** React (`^19.3.1`) + React DOM (`^19.3.1`)
- **Build Tool:** Vite (`^8.4.0`) dengan `@vitejs/plugin-react` (`^6.3.0`)
- **Bahasa:** JavaScript (ES Modules)
- **Styling:** Tailwind CSS v4 (`tailwindcss` dan `@tailwindcss/vite`, dikonfigurasi di `vite.config.js` dan `src/index.css`)
- **Ikon:** Lucide Icons (`lucide-react`)
- **State Management & Persistensi Prototype:** React Context (`BankSampahContext.jsx` + `useBankSampah.js`) + `localStorage`
- **Linter:** `oxlint` (`^1.94.0`)
- **Backend & Database (Rencana):** Supabase (belum diinstal dan belum terhubung)

---

## 2. Fitur yang Sudah Selesai

1. **Tahap 1 — Setup, Layout & Dashboard (`DashboardPage.jsx`)**
2. **Tahap 2 — Manajemen Data Nasabah (`NasabahPage.jsx`)**
3. **Tahap 3 — Manajemen Jenis Sampah (`JenisSampahPage.jsx`)**
4. **Tahap 4 — Transaksi Setoran Sampah (`TransaksiPage.jsx`)**
5. **Tahap 5 — Tabungan Nasabah & Buku Mutasi (`TabunganPage.jsx`)**
6. **Tahap 6 — Penarikan Saldo Nasabah (`PenarikanPage.jsx`)**
7. **Tahap 7 — Halaman Laporan (`ReportsPage.jsx`)**
8. **Tahap 8A — Persiapan Database Supabase (`supabase/migrations/001_initial_schema.sql` FINAL v2):**
   - 5 tabel utama, 2 view (`v_saldo_nasabah` & `v_buku_tabungan` dengan tie-breaker deterministik & `security_invoker = true`), transisi status ketat (`Selesai -> Batal` wajib alasan; `Selesai -> Gagal` ditolak; `Batal`/`Gagal` immutable), INSERT hanya via RPC `create_setoran`/`create_penarikan`, serta `REVOKE`/`GRANT` eksplisit untuk `anon` & `authenticated`.

---

## 3. Fitur yang Belum Dibuat

- **Backend & Autentikasi (Tahap 8B):** Menjalankan migration di Supabase SQL Editor, instalasi `@supabase/supabase-js`, login pengurus, dan migrasi frontend dari `localStorage`/dummy ke Supabase.

---

## 4. Error yang Diketahui

- Tidak ada error pada kode tahap 1 hingga 7.

---

## 5. Cara Menjalankan Proyek

```bash
cd "d:\Projek SIM Tooman"
npm run dev
```
Lalu buka `http://localhost:5173` di browser.
