-- ============================================================================
-- SIM BANK SAMPAH — MIGRATION 001: INITIAL SCHEMA (FINAL v2)
-- ============================================================================
-- Aman untuk dijalankan pada project Supabase BARU melalui SQL Editor.
-- Pembaruan pada FINAL v2:
-- 1. Transisi status diperketat:
--    - Selesai -> Batal (wajib cancelled_reason non-spasi, cancelled_at otomatis NOW())
--    - Selesai -> Gagal (DITOLAK)
--    - Batal / Gagal bersifat terminal & immutable (tidak dapat diubah lagi)
--    - Data transaksi Selesai (termasuk petugas & keterangan) tidak dapat diubah
-- 2. View `v_buku_tabungan` menggunakan tie-breaker deterministik:
--    (tanggal ASC, created_at ASC, Setoran sebelum Penarikan, nomor_transaksi ASC, id ASC)
-- 3. GRANT / REVOKE eksplisit pada seluruh tabel, view, dan RPC untuk `anon` & `authenticated`.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- FUNGSI HELPER: Auto-update kolom updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 1. TABEL NASABAH
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.nasabah (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode_nasabah VARCHAR(20) NOT NULL UNIQUE,
  nama VARCHAR(150) NOT NULL,
  alamat TEXT NOT NULL,
  nomor_telepon VARCHAR(30) NOT NULL,
  tanggal_daftar DATE NOT NULL DEFAULT CURRENT_DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'Aktif'
    CHECK (status IN ('Aktif', 'Nonaktif')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_nasabah_nama ON public.nasabah (nama);
CREATE INDEX IF NOT EXISTS idx_nasabah_status ON public.nasabah (status);

DROP TRIGGER IF EXISTS trg_nasabah_updated_at ON public.nasabah;
CREATE TRIGGER trg_nasabah_updated_at
  BEFORE UPDATE ON public.nasabah
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. TABEL JENIS SAMPAH
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.jenis_sampah (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kode_sampah VARCHAR(20) NOT NULL UNIQUE,
  nama VARCHAR(150) NOT NULL,
  kategori VARCHAR(50) NOT NULL
    CHECK (kategori IN ('Plastik', 'Kertas', 'Logam', 'Kaca', 'Limbah')),
  harga NUMERIC(12, 2) NOT NULL CHECK (harga > 0),
  satuan VARCHAR(20) NOT NULL
    CHECK (satuan IN ('Kg', 'Liter', 'Unit')),
  status VARCHAR(20) NOT NULL DEFAULT 'Aktif'
    CHECK (status IN ('Aktif', 'Nonaktif')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jenis_sampah_kategori ON public.jenis_sampah (kategori);
CREATE INDEX IF NOT EXISTS idx_jenis_sampah_status ON public.jenis_sampah (status);

DROP TRIGGER IF EXISTS trg_jenis_sampah_updated_at ON public.jenis_sampah;
CREATE TRIGGER trg_jenis_sampah_updated_at
  BEFORE UPDATE ON public.jenis_sampah
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. TABEL TRANSAKSI SETORAN
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.transaksi_setoran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor_transaksi VARCHAR(30) NOT NULL UNIQUE,
  nasabah_id UUID NOT NULL REFERENCES public.nasabah(id) ON DELETE RESTRICT,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  total_kg NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_kg >= 0),
  total_liter NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_liter >= 0),
  total_unit NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_unit >= 0),
  total_nilai NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (total_nilai >= 0),
  petugas VARCHAR(150) DEFAULT 'Pengurus',
  keterangan TEXT DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'Selesai'
    CHECK (status IN ('Selesai', 'Gagal', 'Batal')),
  cancelled_at TIMESTAMPTZ,
  cancelled_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_setoran_nasabah_id ON public.transaksi_setoran (nasabah_id);
CREATE INDEX IF NOT EXISTS idx_setoran_tanggal ON public.transaksi_setoran (tanggal);
CREATE INDEX IF NOT EXISTS idx_setoran_status ON public.transaksi_setoran (status);

DROP TRIGGER IF EXISTS trg_setoran_updated_at ON public.transaksi_setoran;
CREATE TRIGGER trg_setoran_updated_at
  BEFORE UPDATE ON public.transaksi_setoran
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. TABEL DETAIL SETORAN
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.detail_setoran (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaksi_id UUID NOT NULL REFERENCES public.transaksi_setoran(id) ON DELETE RESTRICT,
  jenis_sampah_id UUID NOT NULL REFERENCES public.jenis_sampah(id) ON DELETE RESTRICT,
  kode_sampah_snapshot VARCHAR(20) NOT NULL,
  nama_sampah_snapshot VARCHAR(150) NOT NULL,
  satuan_snapshot VARCHAR(20) NOT NULL
    CHECK (satuan_snapshot IN ('Kg', 'Liter', 'Unit')),
  harga_snapshot NUMERIC(12, 2) NOT NULL CHECK (harga_snapshot >= 0),
  berat NUMERIC(12, 2) NOT NULL CHECK (berat > 0),
  subtotal NUMERIC(14, 2) NOT NULL CHECK (subtotal >= 0),
  CONSTRAINT chk_detail_subtotal_exact
    CHECK (subtotal = ROUND(berat * harga_snapshot, 2)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_detail_setoran_transaksi_id ON public.detail_setoran (transaksi_id);
CREATE INDEX IF NOT EXISTS idx_detail_setoran_jenis_id ON public.detail_setoran (jenis_sampah_id);

-- ============================================================================
-- 5. TABEL PENARIKAN SALDO
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.penarikan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor_penarikan VARCHAR(30) NOT NULL UNIQUE,
  nasabah_id UUID NOT NULL REFERENCES public.nasabah(id) ON DELETE RESTRICT,
  tanggal DATE NOT NULL DEFAULT CURRENT_DATE,
  jumlah NUMERIC(14, 2) NOT NULL CHECK (jumlah > 0),
  saldo_sebelum NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (saldo_sebelum >= 0),
  saldo_setelah NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (saldo_setelah >= 0),
  keterangan TEXT DEFAULT '',
  petugas VARCHAR(150) DEFAULT 'Pengurus',
  status VARCHAR(20) NOT NULL DEFAULT 'Selesai'
    CHECK (status IN ('Selesai', 'Gagal', 'Batal')),
  cancelled_at TIMESTAMPTZ,
  cancelled_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_penarikan_nasabah_id ON public.penarikan (nasabah_id);
CREATE INDEX IF NOT EXISTS idx_penarikan_tanggal ON public.penarikan (tanggal);
CREATE INDEX IF NOT EXISTS idx_penarikan_status ON public.penarikan (status);

DROP TRIGGER IF EXISTS trg_penarikan_updated_at ON public.penarikan;
CREATE TRIGGER trg_penarikan_updated_at
  BEFORE UPDATE ON public.penarikan
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 6. VIEW SALDO NASABAH (security_invoker = true)
-- ============================================================================
CREATE OR REPLACE VIEW public.v_saldo_nasabah
WITH (security_invoker = true) AS
SELECT
  n.id,
  n.kode_nasabah,
  n.nama,
  n.alamat,
  n.nomor_telepon,
  n.tanggal_daftar,
  n.status,
  COALESCE(s.total_setoran, 0) AS total_setoran,
  COALESCE(p.total_penarikan, 0) AS total_penarikan,
  COALESCE(s.total_setoran, 0) - COALESCE(p.total_penarikan, 0) AS saldo_saat_ini,
  COALESCE(s.jumlah_setoran, 0) AS jumlah_setoran,
  COALESCE(p.jumlah_penarikan, 0) AS jumlah_penarikan
FROM public.nasabah n
LEFT JOIN (
  SELECT
    nasabah_id,
    SUM(total_nilai) AS total_setoran,
    COUNT(*) AS jumlah_setoran
  FROM public.transaksi_setoran
  WHERE status = 'Selesai'
  GROUP BY nasabah_id
) s ON s.nasabah_id = n.id
LEFT JOIN (
  SELECT
    nasabah_id,
    SUM(jumlah) AS total_penarikan,
    COUNT(*) AS jumlah_penarikan
  FROM public.penarikan
  WHERE status = 'Selesai'
  GROUP BY nasabah_id
) p ON p.nasabah_id = n.id;

-- ============================================================================
-- 7. VIEW BUKU TABUNGAN (Urutan Deterministik + Saldo Berjalan)
-- ============================================================================
CREATE OR REPLACE VIEW public.v_buku_tabungan
WITH (security_invoker = true) AS
SELECT
  m.id,
  m.nasabah_id,
  n.kode_nasabah,
  n.nama AS nama_nasabah,
  m.tanggal,
  m.nomor_transaksi,
  m.jenis_transaksi,
  m.keterangan,
  m.debit,
  m.kredit,
  SUM(m.kredit - m.debit) OVER (
    PARTITION BY m.nasabah_id
    ORDER BY
      m.tanggal ASC,
      m.created_at ASC,
      CASE WHEN m.jenis_transaksi = 'Setoran' THEN 0 ELSE 1 END ASC,
      m.nomor_transaksi ASC,
      m.id ASC
  ) AS saldo_berjalan,
  m.created_at
FROM (
  SELECT
    s.id,
    s.nasabah_id,
    s.tanggal,
    s.nomor_transaksi,
    'Setoran'::VARCHAR(20) AS jenis_transaksi,
    COALESCE(NULLIF(s.keterangan, ''), 'Setoran sampah') AS keterangan,
    0::NUMERIC(14, 2) AS debit,
    s.total_nilai AS kredit,
    s.created_at
  FROM public.transaksi_setoran s
  WHERE s.status = 'Selesai'

  UNION ALL

  SELECT
    p.id,
    p.nasabah_id,
    p.tanggal,
    p.nomor_penarikan AS nomor_transaksi,
    'Penarikan'::VARCHAR(20) AS jenis_transaksi,
    COALESCE(NULLIF(p.keterangan, ''), 'Penarikan saldo') AS keterangan,
    p.jumlah AS debit,
    0::NUMERIC(14, 2) AS kredit,
    p.created_at
  FROM public.penarikan p
  WHERE p.status = 'Selesai'
) m
JOIN public.nasabah n ON n.id = m.nasabah_id;

-- ============================================================================
-- 8. TRIGGER KEAMANAN: ANTI-HAPUS, IMMUTABILITY, & TRANSISI STATUS KETAT
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_financial_delete()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Data transaksi keuangan (%) tidak boleh dihapus permanen. Gunakan pembatalan status Batal.', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_no_delete_setoran ON public.transaksi_setoran;
CREATE TRIGGER trg_no_delete_setoran
  BEFORE DELETE ON public.transaksi_setoran
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_financial_delete();

DROP TRIGGER IF EXISTS trg_no_delete_detail_setoran ON public.detail_setoran;
CREATE TRIGGER trg_no_delete_detail_setoran
  BEFORE DELETE ON public.detail_setoran
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_financial_delete();

DROP TRIGGER IF EXISTS trg_no_delete_penarikan ON public.penarikan;
CREATE TRIGGER trg_no_delete_penarikan
  BEFORE DELETE ON public.penarikan
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_financial_delete();

CREATE OR REPLACE FUNCTION public.prevent_detail_update()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Detail item setoran yang sudah tersimpan tidak dapat diubah.';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_no_update_detail_setoran ON public.detail_setoran;
CREATE TRIGGER trg_no_update_detail_setoran
  BEFORE UPDATE ON public.detail_setoran
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_detail_update();

-- Proteksi ketat header transaksi_setoran
CREATE OR REPLACE FUNCTION public.protect_setoran_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Izinkan update internal hanya saat RPC create_setoran mengisi total header
  IF current_setting('app.via_rpc', true) = 'true' THEN
    RETURN NEW;
  END IF;

  -- Transaksi Batal & Gagal bersifat terminal dan immutable sepenuhnya
  IF OLD.status IN ('Batal', 'Gagal') THEN
    RAISE EXCEPTION 'Transaksi setoran berstatus % bersifat final dan tidak dapat diubah lagi.', OLD.status;
  END IF;

  -- Dari Selesai hanya boleh transisi ke Batal (Selesai -> Gagal ditolak)
  IF OLD.status = 'Selesai' THEN
    IF NEW.status = 'Gagal' THEN
      RAISE EXCEPTION 'Transaksi Selesai tidak dapat diubah menjadi Gagal. Gunakan status Batal dengan alasan pembatalan.';
    END IF;

    IF NEW.status <> 'Batal' THEN
      RAISE EXCEPTION 'Transaksi setoran berstatus Selesai tidak dapat diubah datanya.';
    END IF;

    -- Pastikan hanya status, cancelled_reason, cancelled_at, updated_at yang berubah
    IF NEW.nasabah_id IS DISTINCT FROM OLD.nasabah_id
       OR NEW.nomor_transaksi IS DISTINCT FROM OLD.nomor_transaksi
       OR NEW.tanggal IS DISTINCT FROM OLD.tanggal
       OR NEW.total_kg IS DISTINCT FROM OLD.total_kg
       OR NEW.total_liter IS DISTINCT FROM OLD.total_liter
       OR NEW.total_unit IS DISTINCT FROM OLD.total_unit
       OR NEW.total_nilai IS DISTINCT FROM OLD.total_nilai
       OR NEW.petugas IS DISTINCT FROM OLD.petugas
       OR NEW.keterangan IS DISTINCT FROM OLD.keterangan
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Saat membatalkan transaksi, data pokok (nasabah, nomor, tanggal, nilai, petugas, keterangan) tidak boleh diubah.';
    END IF;

    IF NULLIF(TRIM(COALESCE(NEW.cancelled_reason, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Alasan pembatalan (cancelled_reason) wajib diisi dan tidak boleh hanya spasi.';
    END IF;

    NEW.cancelled_reason = TRIM(NEW.cancelled_reason);
    NEW.cancelled_at = NOW();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_setoran_update ON public.transaksi_setoran;
CREATE TRIGGER trg_protect_setoran_update
  BEFORE UPDATE ON public.transaksi_setoran
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_setoran_update();

-- Proteksi ketat penarikan
CREATE OR REPLACE FUNCTION public.protect_penarikan_update()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IN ('Batal', 'Gagal') THEN
    RAISE EXCEPTION 'Transaksi penarikan berstatus % bersifat final dan tidak dapat diubah lagi.', OLD.status;
  END IF;

  IF OLD.status = 'Selesai' THEN
    IF NEW.status = 'Gagal' THEN
      RAISE EXCEPTION 'Penarikan Selesai tidak dapat diubah menjadi Gagal. Gunakan status Batal dengan alasan pembatalan.';
    END IF;

    IF NEW.status <> 'Batal' THEN
      RAISE EXCEPTION 'Transaksi penarikan berstatus Selesai tidak dapat diubah datanya.';
    END IF;

    IF NEW.nasabah_id IS DISTINCT FROM OLD.nasabah_id
       OR NEW.nomor_penarikan IS DISTINCT FROM OLD.nomor_penarikan
       OR NEW.tanggal IS DISTINCT FROM OLD.tanggal
       OR NEW.jumlah IS DISTINCT FROM OLD.jumlah
       OR NEW.saldo_sebelum IS DISTINCT FROM OLD.saldo_sebelum
       OR NEW.saldo_setelah IS DISTINCT FROM OLD.saldo_setelah
       OR NEW.petugas IS DISTINCT FROM OLD.petugas
       OR NEW.keterangan IS DISTINCT FROM OLD.keterangan
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Saat membatalkan penarikan, data pokok (nasabah, nomor, tanggal, jumlah, petugas, keterangan) tidak boleh diubah.';
    END IF;

    IF NULLIF(TRIM(COALESCE(NEW.cancelled_reason, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Alasan pembatalan (cancelled_reason) wajib diisi dan tidak boleh hanya spasi.';
    END IF;

    NEW.cancelled_reason = TRIM(NEW.cancelled_reason);
    NEW.cancelled_at = NOW();
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_protect_penarikan_update ON public.penarikan;
CREATE TRIGGER trg_protect_penarikan_update
  BEFORE UPDATE ON public.penarikan
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_penarikan_update();

-- ============================================================================
-- 9. VALIDASI SALDO PENARIKAN + ROW LOCKING
-- ============================================================================
CREATE OR REPLACE FUNCTION public.validate_penarikan_saldo()
RETURNS TRIGGER AS $$
DECLARE
  v_saldo_tersedia NUMERIC(14, 2);
BEGIN
  IF NEW.status <> 'Selesai' THEN
    RETURN NEW;
  END IF;

  PERFORM 1 FROM public.nasabah WHERE id = NEW.nasabah_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nasabah tidak ditemukan.';
  END IF;

  SELECT
    COALESCE((
      SELECT SUM(total_nilai)
      FROM public.transaksi_setoran
      WHERE nasabah_id = NEW.nasabah_id AND status = 'Selesai'
    ), 0)
    -
    COALESCE((
      SELECT SUM(jumlah)
      FROM public.penarikan
      WHERE nasabah_id = NEW.nasabah_id
        AND status = 'Selesai'
        AND id <> NEW.id
    ), 0)
  INTO v_saldo_tersedia;

  IF NEW.jumlah > v_saldo_tersedia THEN
    RAISE EXCEPTION 'Saldo nasabah tidak mencukupi. Saldo tersedia: %, diminta: %',
      v_saldo_tersedia, NEW.jumlah;
  END IF;

  NEW.saldo_sebelum := v_saldo_tersedia;
  NEW.saldo_setelah := v_saldo_tersedia - NEW.jumlah;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validate_penarikan_saldo ON public.penarikan;
CREATE TRIGGER trg_validate_penarikan_saldo
  BEFORE INSERT OR UPDATE ON public.penarikan
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_penarikan_saldo();

-- ============================================================================
-- 10. RPC ATOMIC: CREATE SETORAN (SECURITY INVOKER)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_setoran(
  p_nasabah_id UUID,
  p_nomor_transaksi VARCHAR,
  p_tanggal DATE,
  p_petugas VARCHAR,
  p_keterangan TEXT,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_transaksi_id UUID;
  v_nasabah_status VARCHAR(20);
  v_item JSONB;
  v_sampah RECORD;
  v_berat NUMERIC(12, 2);
  v_subtotal NUMERIC(14, 2);
  v_total_kg NUMERIC(12, 2) := 0;
  v_total_liter NUMERIC(12, 2) := 0;
  v_total_unit NUMERIC(12, 2) := 0;
  v_total_nilai NUMERIC(14, 2) := 0;
BEGIN
  PERFORM set_config('app.via_rpc', 'true', true);

  SELECT status INTO v_nasabah_status
  FROM public.nasabah
  WHERE id = p_nasabah_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nasabah tidak ditemukan.';
  END IF;

  IF v_nasabah_status <> 'Aktif' THEN
    RAISE EXCEPTION 'Nasabah berstatus Nonaktif tidak dapat melakukan setoran baru.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Minimal satu jenis sampah harus ditambahkan.';
  END IF;

  INSERT INTO public.transaksi_setoran (
    nomor_transaksi, nasabah_id, tanggal, petugas, keterangan, status
  )
  VALUES (
    p_nomor_transaksi, p_nasabah_id, COALESCE(p_tanggal, CURRENT_DATE),
    COALESCE(NULLIF(TRIM(p_petugas), ''), 'Pengurus'),
    COALESCE(p_keterangan, ''), 'Selesai'
  )
  RETURNING id INTO v_transaksi_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_berat := ROUND((v_item->>'berat')::NUMERIC, 2);
    IF v_berat IS NULL OR v_berat <= 0 THEN
      RAISE EXCEPTION 'Berat/jumlah sampah harus lebih dari 0.';
    END IF;

    SELECT id, kode_sampah, nama, satuan, harga, status
    INTO v_sampah
    FROM public.jenis_sampah
    WHERE id = (v_item->>'jenis_sampah_id')::UUID;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Jenis sampah tidak ditemukan.';
    END IF;

    IF v_sampah.status <> 'Aktif' THEN
      RAISE EXCEPTION 'Jenis sampah % (%) berstatus Nonaktif dan tidak dapat digunakan.',
        v_sampah.nama, v_sampah.kode_sampah;
    END IF;

    v_subtotal := ROUND(v_berat * v_sampah.harga, 2);
    v_total_nilai := v_total_nilai + v_subtotal;

    IF v_sampah.satuan = 'Kg' THEN
      v_total_kg := v_total_kg + v_berat;
    ELSIF v_sampah.satuan = 'Liter' THEN
      v_total_liter := v_total_liter + v_berat;
    ELSE
      v_total_unit := v_total_unit + v_berat;
    END IF;

    INSERT INTO public.detail_setoran (
      transaksi_id, jenis_sampah_id,
      kode_sampah_snapshot, nama_sampah_snapshot, satuan_snapshot, harga_snapshot,
      berat, subtotal
    )
    VALUES (
      v_transaksi_id, v_sampah.id,
      v_sampah.kode_sampah, v_sampah.nama, v_sampah.satuan, v_sampah.harga,
      v_berat, v_subtotal
    );
  END LOOP;

  UPDATE public.transaksi_setoran
  SET
    total_kg = v_total_kg,
    total_liter = v_total_liter,
    total_unit = v_total_unit,
    total_nilai = v_total_nilai
  WHERE id = v_transaksi_id;

  RETURN v_transaksi_id;
END;
$$;

-- ============================================================================
-- 11. RPC ATOMIC: CREATE PENARIKAN (SECURITY INVOKER)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_penarikan(
  p_nasabah_id UUID,
  p_nomor_penarikan VARCHAR,
  p_tanggal DATE,
  p_jumlah NUMERIC,
  p_keterangan TEXT,
  p_petugas VARCHAR
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_nasabah_status VARCHAR(20);
  v_penarikan_id UUID;
BEGIN
  PERFORM set_config('app.via_rpc', 'true', true);

  SELECT status INTO v_nasabah_status
  FROM public.nasabah
  WHERE id = p_nasabah_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nasabah tidak ditemukan.';
  END IF;

  IF v_nasabah_status <> 'Aktif' THEN
    RAISE EXCEPTION 'Nasabah berstatus Nonaktif tidak dapat melakukan penarikan baru.';
  END IF;

  IF p_jumlah IS NULL OR p_jumlah <= 0 THEN
    RAISE EXCEPTION 'Nominal penarikan harus lebih dari 0.';
  END IF;

  INSERT INTO public.penarikan (
    nomor_penarikan, nasabah_id, tanggal, jumlah, keterangan, petugas, status
  )
  VALUES (
    p_nomor_penarikan, p_nasabah_id, COALESCE(p_tanggal, CURRENT_DATE),
    ROUND(p_jumlah, 2), COALESCE(p_keterangan, ''),
    COALESCE(NULLIF(TRIM(p_petugas), ''), 'Pengurus'), 'Selesai'
  )
  RETURNING id INTO v_penarikan_id;

  RETURN v_penarikan_id;
END;
$$;

-- ============================================================================
-- 12. ROW LEVEL SECURITY (RLS) & EXPLICIT PERMISSIONS
-- ============================================================================
ALTER TABLE public.nasabah ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jenis_sampah ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaksi_setoran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.detail_setoran ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.penarikan ENABLE ROW LEVEL SECURITY;

-- Cabut semua hak akses default dari PUBLIC dan anon pada seluruh tabel
REVOKE ALL ON TABLE
  public.nasabah,
  public.jenis_sampah,
  public.transaksi_setoran,
  public.detail_setoran,
  public.penarikan
FROM PUBLIC, anon;

-- Berikan hak akses tabel secara eksplisit kepada role authenticated
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.nasabah TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.jenis_sampah TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.transaksi_setoran TO authenticated;
GRANT SELECT, INSERT ON TABLE public.detail_setoran TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.penarikan TO authenticated;

-- RLS Policies
DROP POLICY IF EXISTS "Pengurus authenticated akses penuh nasabah" ON public.nasabah;
CREATE POLICY "Pengurus authenticated akses penuh nasabah"
  ON public.nasabah FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Pengurus authenticated akses penuh jenis_sampah" ON public.jenis_sampah;
CREATE POLICY "Pengurus authenticated akses penuh jenis_sampah"
  ON public.jenis_sampah FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Pengurus select setoran" ON public.transaksi_setoran;
DROP POLICY IF EXISTS "Pengurus insert setoran" ON public.transaksi_setoran;
DROP POLICY IF EXISTS "Pengurus update setoran" ON public.transaksi_setoran;
CREATE POLICY "Pengurus select setoran"
  ON public.transaksi_setoran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Pengurus insert setoran"
  ON public.transaksi_setoran FOR INSERT TO authenticated
  WITH CHECK (current_setting('app.via_rpc', true) = 'true');
CREATE POLICY "Pengurus update setoran"
  ON public.transaksi_setoran FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Pengurus select detail_setoran" ON public.detail_setoran;
DROP POLICY IF EXISTS "Pengurus insert detail_setoran" ON public.detail_setoran;
CREATE POLICY "Pengurus select detail_setoran"
  ON public.detail_setoran FOR SELECT TO authenticated USING (true);
CREATE POLICY "Pengurus insert detail_setoran"
  ON public.detail_setoran FOR INSERT TO authenticated
  WITH CHECK (current_setting('app.via_rpc', true) = 'true');

DROP POLICY IF EXISTS "Pengurus select penarikan" ON public.penarikan;
DROP POLICY IF EXISTS "Pengurus insert penarikan" ON public.penarikan;
DROP POLICY IF EXISTS "Pengurus update penarikan" ON public.penarikan;
CREATE POLICY "Pengurus select penarikan"
  ON public.penarikan FOR SELECT TO authenticated USING (true);
CREATE POLICY "Pengurus insert penarikan"
  ON public.penarikan FOR INSERT TO authenticated
  WITH CHECK (current_setting('app.via_rpc', true) = 'true');
CREATE POLICY "Pengurus update penarikan"
  ON public.penarikan FOR UPDATE TO authenticated
  USING (true) WITH CHECK (true);

-- Permission Eksplisit untuk RPC & Views
REVOKE ALL ON FUNCTION public.create_setoran(UUID, VARCHAR, DATE, VARCHAR, TEXT, JSONB)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_setoran(UUID, VARCHAR, DATE, VARCHAR, TEXT, JSONB)
  TO authenticated;

REVOKE ALL ON FUNCTION public.create_penarikan(UUID, VARCHAR, DATE, NUMERIC, TEXT, VARCHAR)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_penarikan(UUID, VARCHAR, DATE, NUMERIC, TEXT, VARCHAR)
  TO authenticated;

REVOKE ALL ON TABLE public.v_saldo_nasabah FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.v_saldo_nasabah TO authenticated;

REVOKE ALL ON TABLE public.v_buku_tabungan FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.v_buku_tabungan TO authenticated;
