import {
  EventShopItem,
  GameStateData,
  GlobalEventConfig,
  UserSession,
  WeatherType,
} from '../types/game';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const LOCAL_SESSION_KEY = 'juragan-cupang-local-session-v1';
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
  if (isSupabaseConfigured && supabase) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('username, role')
      .eq('id', user.id)
      .maybeSingle();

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

  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
}

export async function signInWithEmail(
  email: string,
  password: string,
  demoAsAdmin = false
): Promise<{ session: UserSession | null; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { session: null, error: 'Email dan kata sandi wajib diisi.' };
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error || !data.user) {
      return { session: null, error: error?.message || 'Gagal login.' };
    }
    const session = await getCurrentSession();
    return { session };
  }

  const localSession: UserSession = {
    id: `local-${cleanEmail}`,
    email: cleanEmail,
    username: cleanEmail.split('@')[0] || 'Juragan',
    role: demoAsAdmin ? 'admin' : 'player',
    mode: 'local',
  };
  try {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localSession));
  } catch {
    // ignore
  }
  return { session: localSession };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  username: string,
  demoAsAdmin = false
): Promise<{ session: UserSession | null; message?: string; error?: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = username.trim() || cleanEmail.split('@')[0] || 'Juragan';
  if (!cleanEmail || password.length < 6) {
    return { session: null, error: 'Email valid & kata sandi min 6 karakter.' };
  }

  if (isSupabaseConfigured && supabase) {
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
        message: 'Akun dibuat! Cek email untuk konfirmasi lalu login.',
      };
    }
    const session = await getCurrentSession();
    return { session, message: 'Akun berhasil dibuat & login!' };
  }

  const localSession: UserSession = {
    id: `local-${cleanEmail}`,
    email: cleanEmail,
    username: cleanName,
    role: demoAsAdmin ? 'admin' : 'player',
    mode: 'local',
  };
  try {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localSession));
  } catch {
    // ignore
  }
  return { session: localSession, message: 'Akun lokal aktif!' };
}

export async function signOutSession(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
  try {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  } catch {
    // ignore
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
    return { ok: true };
  }
  const { error } = await supabase.from('player_saves').upsert(
    {
      user_id: userId,
      state_json: { ...state, lastSavedAt: Date.now() },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) return { ok: false, error: error.message };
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
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_EVENT_KEY && e.newValue) {
        try {
          onUpdate({ ...DEFAULT_GLOBAL_EVENT, ...(JSON.parse(e.newValue) as Partial<GlobalEventConfig>) });
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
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
