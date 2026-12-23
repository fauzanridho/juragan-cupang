import {
  ContestEntryRow,
  EventShopItem,
  Fish,
  GameStateData,
  GlobalEventConfig,
  LeaderboardEntry,
  LiveMarketListing,
  PlayerShowcase,
  UserSession,
  WeatherType,
} from '../types/game';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_EVENT_KEY = 'juragan-cupang-global-event-v1';

export const DEFAULT_GLOBAL_EVENT: GlobalEventConfig = {
  weatherType: 'sunny',
  weatherEndsAt: 0,
  weatherStartedBy: 'auto',
  eventActive: false,
  eventBanner: '',
  eventIncomeMult: 1,
  eventShopItems: [],
};

function mapRowToGlobalEvent(row: Record<string, unknown>): GlobalEventConfig {
  const weatherType = (row.weather_type as WeatherType) || 'sunny';
  const items = Array.isArray(row.event_shop_items)
    ? (row.event_shop_items as EventShopItem[])
    : [];
  return {
    weatherType,
    weatherEndsAt: Number(row.weather_ends_at) || 0,
    weatherStartedBy: row.weather_started_by === 'admin' ? 'admin' : 'auto',
    eventActive: Boolean(row.event_active),
    eventBanner: typeof row.event_banner === 'string' ? row.event_banner : '',
    eventIncomeMult: Math.max(1, Number(row.event_income_mult) || 1),
    eventShopItems: items,
  };
}

export async function getCurrentSession(): Promise<UserSession | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('username, role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError) {
    console.error('[JuraganCupang] Gagal membaca profiles:', profileError);
  }

  return {
    id: user.id,
    email: user.email ?? '',
    username:
      (profile?.username as string | undefined) ||
      (user.user_metadata?.username as string | undefined) ||
      (user.email ? user.email.split('@')[0] : 'Juragan'),
    role: profile?.role === 'admin' ? 'admin' : 'player',
    mode: 'supabase',
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ session: UserSession | null; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { session: null, error: 'Email dan kata sandi wajib diisi.' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { session: null, error: 'Layanan akun sedang tidak tersedia. Coba lagi nanti.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error || !data.user) {
    return { session: null, error: error?.message || 'Email atau kata sandi salah.' };
  }
  const session = await getCurrentSession();
  return { session };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  username: string
): Promise<{ session: UserSession | null; message?: string; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = username.trim() || cleanEmail.split('@')[0] || 'Juragan';
  if (!cleanEmail || password.length < 6) {
    return { session: null, error: 'Masukkan email valid dan kata sandi minimal 6 karakter.' };
  }

  if (!isSupabaseConfigured || !supabase) {
    return { session: null, error: 'Layanan pendaftaran sedang tidak tersedia.' };
  }

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: { username: cleanName },
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
    },
  });
  if (error) {
    return { session: null, error: error.message };
  }
  if (!data.session) {
    return {
      session: null,
      message: 'Akun dibuat! Buka email kamu untuk konfirmasi lalu masuk kembali.',
    };
  }
  const session = await getCurrentSession();
  return { session, message: 'Akun berhasil dibuat!' };
}

export async function signOutSession(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
}

export async function loadCloudSave(userId: string): Promise<GameStateData | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase
    .from('player_saves')
    .select('state_json')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data?.state_json) return null;
  return data.state_json as GameStateData;
}

export async function saveCloudSave(
  userId: string,
  state: GameStateData
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Cloud save tidak aktif.' };
  }
  const nowIso = new Date().toISOString();
  const { error } = await supabase.from('player_saves').upsert(
    {
      user_id: userId,
      state_json: { ...state, lastSavedAt: Date.now() },
      updated_at: nowIso,
    },
    { onConflict: 'user_id' }
  );
  if (error) return { ok: false, error: error.message };

  // Sinkronkan statistik publik ke profiles untuk Leaderboard Global & Kunjungan
  const baseProfilePatch = {
    coins: Math.max(0, Math.floor(state.coins)),
    pearls: Math.max(0, Math.floor(state.pearls)),
    unlocked_slots: state.unlockedSlots,
    updated_at: nowIso,
  };
  supabase
    .from('profiles')
    .update({
      ...baseProfilePatch,
      collection_count: state.collectionLog?.length ?? 1,
      trophies: state.trophies ?? 0,
      title: state.equippedTitle ?? null,
      shop_level: state.shopLevel ?? 1,
    })
    .eq('id', userId)
    .then(({ error: profErr }) => {
      if (profErr) {
        // Fallback ke kolom dasar jika migrasi Beta 1.1/1.2 belum lengkap
        supabase?.from('profiles').update(baseProfilePatch).eq('id', userId).then(() => {});
      }
    });

  return { ok: true };
}

export async function fetchGlobalEventConfig(): Promise<GlobalEventConfig> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('global_event_config')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (!error && data) {
      return mapRowToGlobalEvent(data as Record<string, unknown>);
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_EVENT_KEY);
    if (raw) {
      return { ...DEFAULT_GLOBAL_EVENT, ...(JSON.parse(raw) as Partial<GlobalEventConfig>) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_GLOBAL_EVENT;
}

export async function updateGlobalEventConfig(
  config: GlobalEventConfig
): Promise<{ ok: boolean; error?: string }> {
  try {
    localStorage.setItem(LOCAL_EVENT_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('global_event_config').upsert(
      {
        id: 1,
        weather_type: config.weatherType,
        weather_ends_at: config.weatherEndsAt,
        weather_started_by: config.weatherStartedBy,
        event_active: config.eventActive,
        event_banner: config.eventBanner,
        event_income_mult: config.eventIncomeMult,
        event_shop_items: config.eventShopItems,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, error: error.message };
  }

  return { ok: true };
}

export function subscribeGlobalEventConfig(
  onUpdate: (cfg: GlobalEventConfig) => void
): () => void {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }

  const channel = supabase
    .channel('juragan-cupang-global-event')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'global_event_config',
        filter: 'id=eq.1',
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onUpdate(mapRowToGlobalEvent(payload.new as Record<string, unknown>));
        }
      }
    )
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
  };
}

export interface AdminPlayerRow {
  id: string;
  username: string;
  role: 'player' | 'admin';
  coins?: number;
  shop_level?: number;
  trophies?: number;
  collection_count?: number;
  updated_at: string;
}

export async function fetchAdminPlayers(): Promise<{
  players: AdminPlayerRow[];
  totalCount: number;
  error?: string;
  partialSchema?: boolean;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { players: [], totalCount: 0, error: 'Supabase belum terkonfigurasi.' };
  }

  // 1. Coba query lengkap Beta 1.2
  const full = await supabase
    .from('profiles')
    .select('id, username, role, coins, shop_level, trophies, collection_count, updated_at', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .limit(15);

  if (!full.error && full.data) {
    return {
      players: full.data as AdminPlayerRow[],
      totalCount: full.count ?? full.data.length,
    };
  }

  // 2. Fallback ke kolom dasar (jika migrasi Beta 1.1/1.2 belum dijalankan di Supabase)
  const basic = await supabase
    .from('profiles')
    .select('id, username, role, updated_at', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .limit(15);

  if (!basic.error && basic.data) {
    return {
      players: basic.data as AdminPlayerRow[],
      totalCount: basic.count ?? basic.data.length,
      partialSchema: true,
    };
  }

  return {
    players: [],
    totalCount: 0,
    error: basic.error?.message || full.error?.message || 'Gagal membaca tabel profiles.',
  };
}

// === Beta 1.1 & 1.2: Leaderboard Global ===
export async function fetchLeaderboard(
  sortBy: 'coins' | 'collection_count' | 'trophies' = 'coins'
): Promise<LeaderboardEntry[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const full = await supabase
    .from('profiles')
    .select('id, username, title, shop_level, likes_count, coins, pearls, unlocked_slots, collection_count, trophies')
    .order(sortBy, { ascending: false })
    .limit(15);

  if (!full.error && full.data) return full.data as LeaderboardEntry[];

  // Fallback jika kolom Beta 1.2 belum ada di DB
  const b11 = await supabase
    .from('profiles')
    .select('id, username, coins, pearls, unlocked_slots, collection_count, trophies')
    .order(sortBy, { ascending: false })
    .limit(15);

  if (!b11.error && b11.data) return b11.data as LeaderboardEntry[];
  return [];
}

// === Beta 1.2: Kunjungan Rak Juragan Lain ===
export async function fetchPlayerShowcase(targetUserId: string): Promise<PlayerShowcase | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.rpc('get_player_showcase', {
    target_user_id: targetUserId,
  });
  if (error || !data) return null;
  return data as PlayerShowcase;
}

export async function likePlayerShop(
  targetUserId: string
): Promise<{ ok: boolean; likesCount?: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Offline' };
  const { data, error } = await supabase.rpc('like_player_shop', {
    target_user_id: targetUserId,
  });
  if (error || data === null || data === undefined) {
    return { ok: false, error: error?.message || 'Gagal memberi like.' };
  }
  if (typeof data === 'number') {
    return { ok: true, likesCount: data };
  }
  const res = data as { ok?: boolean; likes_count?: number; error?: string };
  if (res.ok === false) return { ok: false, error: res.error || 'Gagal memberi like.' };
  return { ok: true, likesCount: typeof res.likes_count === 'number' ? res.likes_count : undefined };
}

// === Beta 1.1: Kontes Cupang Mingguan ===
export async function submitContestEntryCloud(entry: {
  weekKey: string;
  userId: string;
  username: string;
  fish: Fish;
  score: number;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Offline' };
  const { error } = await supabase.from('contest_entries').upsert(
    {
      week_key: entry.weekKey,
      user_id: entry.userId,
      username: entry.username,
      fish_name: entry.fish.name,
      rarity: entry.fish.rarity,
      tail: entry.fish.tail,
      pattern: entry.fish.pattern,
      mutation: entry.fish.mutation,
      score: entry.score,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'week_key,user_id' }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchContestLeaderboard(weekKey: string): Promise<ContestEntryRow[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('contest_entries')
    .select('*')
    .eq('week_key', weekKey)
    .order('score', { ascending: false })
    .limit(15);

  if (error || !data) return [];
  return data as ContestEntryRow[];
}

// === Beta 1.1: Pasar Mutiara Live PvP ===
export async function fetchLiveMarketListings(): Promise<LiveMarketListing[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('live_market_listings')
    .select('*')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(25);

  if (error || !data) return [];
  return data as LiveMarketListing[];
}

export async function createLiveMarketListing(
  sellerId: string,
  sellerName: string,
  fish: Fish,
  pricePearls: number
): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Cloud tidak aktif.' };
  const { data, error } = await supabase
    .from('live_market_listings')
    .insert({
      seller_id: sellerId,
      seller_name: sellerName,
      fish_json: { ...fish, isListed: false },
      price_pearls: pricePearls,
      status: 'active',
    })
    .select('id')
    .single();

  if (error) return { ok: false, error: error.message };
  return { ok: true, id: data?.id as string };
}

export async function cancelLiveMarketListing(
  listingId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Cloud tidak aktif.' };
  const { error } = await supabase
    .from('live_market_listings')
    .update({ status: 'cancelled' })
    .eq('id', listingId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function purchaseLiveMarketListing(
  listingId: string
): Promise<{ ok: boolean; fish?: Fish; pricePearls?: number; sellerName?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Cloud tidak aktif.' };
  const { data, error } = await supabase.rpc('purchase_live_market_listing', {
    p_listing_id: listingId,
  });
  if (error || !data) return { ok: false, error: error?.message || 'Gagal membeli.' };
  const res = data as {
    ok: boolean;
    fish_json?: Fish;
    price_pearls?: number;
    seller_name?: string;
    error?: string;
  };
  if (!res.ok) return { ok: false, error: res.error || 'Gagal membeli.' };
  return {
    ok: true,
    fish: res.fish_json,
    pricePearls: res.price_pearls,
    sellerName: res.seller_name,
  };
}

export async function claimLiveMarketPayouts(): Promise<{
  ok: boolean;
  count: number;
  netPearls: number;
  taxPearls: number;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, count: 0, netPearls: 0, taxPearls: 0, error: 'Cloud tidak aktif.' };
  }
  const { data, error } = await supabase.rpc('claim_live_market_payouts');
  if (error || !data) {
    return { ok: false, count: 0, netPearls: 0, taxPearls: 0, error: error?.message };
  }
  const res = data as {
    ok?: boolean;
    count?: number;
    net_pearls?: number;
    tax_pearls?: number;
    error?: string;
  };
  if (!res.ok) {
    return { ok: false, count: 0, netPearls: 0, taxPearls: 0, error: res.error };
  }
  return {
    ok: true,
    count: Number(res.count) || 0,
    netPearls: Number(res.net_pearls) || 0,
    taxPearls: Number(res.tax_pearls) || 0,
  };
}
