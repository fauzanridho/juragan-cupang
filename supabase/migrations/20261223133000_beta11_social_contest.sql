-- Beta 1.1: Leaderboard Global, Kontes Cupang Mingguan, dan Pasar Mutiara Live PvP

-- 1. Tambah kolom statistik koleksi & piala di profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS collection_count INT NOT NULL DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS trophies INT NOT NULL DEFAULT 0;

-- Izinkan semua pemain login melihat daftar leaderboard (hanya data publik game)
DROP POLICY IF EXISTS "profiles_leaderboard_select" ON public.profiles;
CREATE POLICY "profiles_leaderboard_select" ON public.profiles
  FOR SELECT TO authenticated USING (true);

-- 2. Tabel Kontes Cupang Mingguan (Betta Show)
CREATE TABLE IF NOT EXISTS public.contest_entries (
  week_key TEXT NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  fish_name TEXT NOT NULL,
  rarity TEXT NOT NULL,
  tail TEXT NOT NULL,
  pattern TEXT NOT NULL,
  mutation TEXT NOT NULL DEFAULT 'normal',
  score INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (week_key, user_id)
);

ALTER TABLE public.contest_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contest_read_all" ON public.contest_entries;
CREATE POLICY "contest_read_all" ON public.contest_entries
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "contest_upsert_own" ON public.contest_entries;
CREATE POLICY "contest_upsert_own" ON public.contest_entries
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.contest_entries TO authenticated;

-- 3. Tabel Pasar Mutiara Live antar Pemain (PvP)
CREATE TABLE IF NOT EXISTS public.live_market_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_name TEXT NOT NULL,
  fish_json JSONB NOT NULL,
  price_pearls INT NOT NULL CHECK (price_pearls > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'cancelled')),
  buyer_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.live_market_listings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "live_market_read_active" ON public.live_market_listings;
CREATE POLICY "live_market_read_active" ON public.live_market_listings
  FOR SELECT TO authenticated USING (status = 'active' OR seller_id = auth.uid() OR buyer_id = auth.uid());

DROP POLICY IF EXISTS "live_market_insert_own" ON public.live_market_listings;
CREATE POLICY "live_market_insert_own" ON public.live_market_listings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = seller_id);

DROP POLICY IF EXISTS "live_market_update_own" ON public.live_market_listings;
CREATE POLICY "live_market_update_own" ON public.live_market_listings
  FOR UPDATE TO authenticated USING (auth.uid() = seller_id);

GRANT SELECT, INSERT, UPDATE ON public.live_market_listings TO authenticated;

-- Fungsi atomik untuk membeli listing pemain lain agar tidak double-buy
CREATE OR REPLACE FUNCTION public.purchase_live_market_listing(p_listing_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.live_market_listings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Harus login terlebih dahulu.');
  END IF;

  SELECT * INTO v_row
  FROM public.live_market_listings
  WHERE id = p_listing_id AND status = 'active'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Ikan sudah terjual atau dibatalkan.');
  END IF;

  IF v_row.seller_id = auth.uid() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Tidak bisa membeli listing milik sendiri.');
  END IF;

  UPDATE public.live_market_listings
  SET status = 'sold', buyer_id = auth.uid()
  WHERE id = p_listing_id;

  RETURN jsonb_build_object(
    'ok', true,
    'fish_json', v_row.fish_json,
    'price_pearls', v_row.price_pearls,
    'seller_name', v_row.seller_name
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.purchase_live_market_listing(UUID) TO authenticated;
