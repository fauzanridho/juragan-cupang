-- Skema database Juragan Cupang (PostgreSQL / Supabase)
-- Jalankan file ini di Supabase SQL Editor untuk mengaktifkan Login, Cloud Save, Admin Panel Realtime, dan Pasar.

-- 1. Profil pemain + role admin
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin')),
  coins BIGINT NOT NULL DEFAULT 50 CHECK (coins >= 0),
  pearls INT NOT NULL DEFAULT 0 CHECK (pearls >= 0),
  unlocked_slots INT NOT NULL DEFAULT 2 CHECK (unlocked_slots BETWEEN 1 AND 12),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Jika tabel profiles sudah ada sebelumnya, tambahkan kolom role
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'player';

-- 2. Cloud Save (JSONB lengkap agar sinkron mulus antar perangkat)
CREATE TABLE IF NOT EXISTS player_saves (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  state_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Konfigurasi Event, Cuaca Global, dan Telur Event di Shop (dikontrol Admin Panel)
CREATE TABLE IF NOT EXISTS global_event_config (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  weather_type TEXT NOT NULL DEFAULT 'sunny' CHECK (weather_type IN ('sunny', 'rain', 'full_moon', 'golden_hour')),
  weather_ends_at BIGINT NOT NULL DEFAULT 0,
  weather_started_by TEXT NOT NULL DEFAULT 'auto' CHECK (weather_started_by IN ('auto', 'admin')),
  event_active BOOLEAN NOT NULL DEFAULT false,
  event_banner TEXT NOT NULL DEFAULT '',
  event_income_mult NUMERIC NOT NULL DEFAULT 1.0,
  event_shop_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO global_event_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 4. Trigger otomatis membuat profil saat user baru mendaftar
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    'player'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_event_config ENABLE ROW LEVEL SECURITY;

-- Profiles: baca semua username/role sendiri, update profil sendiri tanpa bisa ubah role
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())
  );

-- Player saves: hanya pemilik akun yang bisa baca & tulis
DROP POLICY IF EXISTS "saves_owner_all" ON player_saves;
CREATE POLICY "saves_owner_all" ON player_saves
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Global event config: semua pemain (termasuk tamu) bisa baca, HANYA admin yang bisa ubah
DROP POLICY IF EXISTS "event_config_read_all" ON global_event_config;
CREATE POLICY "event_config_read_all" ON global_event_config
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "event_config_admin_write" ON global_event_config;
CREATE POLICY "event_config_admin_write" ON global_event_config
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 6. Aktifkan Realtime agar perubahan Admin Panel langsung terasa di semua player
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'global_event_config'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE global_event_config;
  END IF;
END $$;

-- 7. Tabel Marketplace (opsional untuk fase PvP live)
CREATE TABLE IF NOT EXISTS fish (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id),
  name TEXT NOT NULL,
  rarity TEXT NOT NULL CHECK (rarity IN ('common','uncommon','rare','epic','mythic')),
  tail TEXT NOT NULL CHECK (tail IN ('plakat','halfmoon','crowntail','rosetail')),
  pattern TEXT NOT NULL CHECK (pattern IN ('solid','koi','marble','galaxy')),
  mutation TEXT NOT NULL DEFAULT 'normal' CHECK (mutation IN ('normal','iridescent','albino','biolum')),
  primary_color TEXT NOT NULL,
  accent_color TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'fry' CHECK (stage IN ('fry','juvenile','adult')),
  generation INT NOT NULL DEFAULT 1,
  breed_count INT NOT NULL DEFAULT 0 CHECK (breed_count BETWEEN 0 AND 3),
  in_museum BOOLEAN NOT NULL DEFAULT false,
  is_listed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS market_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL REFERENCES profiles(id),
  fish_id UUID UNIQUE NOT NULL REFERENCES fish(id),
  price_pearls INT NOT NULL CHECK (price_pearls > 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','sold','cancelled','expired')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '48 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- CARA MENJADIKAN AKUNMU ADMIN (jalankan manual sekali di SQL Editor setelah daftar akun):
-- UPDATE profiles SET role = 'admin'
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'emailkamu@domain.com');
