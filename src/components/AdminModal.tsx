import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Check,
  CloudRain,
  Coins,
  Egg,
  Flame,
  Megaphone,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Store,
  Sun,
  Trash2,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  EGG_PITY_THRESHOLD,
  MAX_SLOTS,
  MUTATION_LABELS,
  RACK_THEMES,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_LABELS,
  SHOP_LEVELS,
  WEATHER_CATALOG,
} from '../data/catalog';
import {
  AdminPlayerRow,
  fetchAdminPlayers,
  saveCloudSave,
  updateGlobalEventConfig,
} from '../services/cloudService';
import { useGameStore } from '../store/useGameStore';
import {
  EventShopItem,
  MutationType,
  RackThemeId,
  Rarity,
  ShopLevel,
  WeatherType,
} from '../types/game';
import { formatCompactId } from '../utils/format';

interface AdminModalProps {
  onClose: () => void;
}

type AdminTab = 'event' | 'shop' | 'state' | 'players';

const WEATHER_OPTIONS: { type: WeatherType; icon: React.ReactNode }[] = [
  { type: 'sunny', icon: <Sun size={16} /> },
  { type: 'rain', icon: <CloudRain size={16} /> },
  { type: 'full_moon', icon: <Moon size={16} /> },
  { type: 'golden_hour', icon: <Flame size={16} /> },
];

const MULT_OPTIONS = [1, 1.5, 2, 3, 5, 10];
const DURATION_OPTIONS = [
  { min: 5, label: '5m' },
  { min: 15, label: '15m' },
  { min: 30, label: '30m' },
  { min: 60, label: '1 Jam' },
  { min: 120, label: '2 Jam' },
];

function formatRemain(endsAt: number): string {
  const sec = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  const m = Math.floor(sec / 60);
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function formatDateShort(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export const AdminModal: React.FC<AdminModalProps> = ({ onClose }) => {
  const session = useGameStore((s) => s.session);
  const globalEvent = useGameStore((s) => s.globalEvent);
  const activeWeather = useGameStore((s) => s.activeWeather);
  const coins = useGameStore((s) => s.coins);
  const pearls = useGameStore((s) => s.pearls);
  const unlockedSlots = useGameStore((s) => s.unlockedSlots);
  const trophies = useGameStore((s) => s.trophies ?? 0);
  const shopLevel = (useGameStore((s) => s.shopLevel ?? 1) as ShopLevel);
  const eggPityCounter = useGameStore((s) => s.eggPityCounter ?? 0);
  const loginStreak = useGameStore((s) => s.loginStreak ?? 0);
  const rackTheme = (useGameStore((s) => s.rackTheme ?? 'teak') as RackThemeId);
  const assistant = useGameStore((s) => s.assistant ?? { autoHarvestUntil: 0, autoWaterUntil: 0 });
  const applyGlobalEvent = useGameStore((s) => s.applyGlobalEvent);
  const adminPatchState = useGameStore((s) => s.adminPatchState);
  const adminForceRestock = useGameStore((s) => s.adminForceRestock);
  const adminSpawnMiniEvent = useGameStore((s) => s.adminSpawnMiniEvent);
  const adminResetDailyOrders = useGameStore((s) => s.adminResetDailyOrders);
  const getSerializableState = useGameStore((s) => s.getSerializableState);
  const showToast = useGameStore((s) => s.showToast);

  const [tab, setTab] = useState<AdminTab>('event');
  const [weatherType, setWeatherType] = useState<WeatherType>(activeWeather.type);
  const [durationMin, setDurationMin] = useState(15);

  const [eventActive, setEventActive] = useState(globalEvent.eventActive);
  const [eventBanner, setEventBanner] = useState(globalEvent.eventBanner);
  const [eventIncomeMult, setEventIncomeMult] = useState(globalEvent.eventIncomeMult);
  const [eventShopItems, setEventShopItems] = useState<EventShopItem[]>(globalEvent.eventShopItems);

  const [eggLabel, setEggLabel] = useState('Telur Event Spesial');
  const [eggCost, setEggCost] = useState(1200);
  const [eggRarity, setEggRarity] = useState<Rarity>('epic');
  const [eggMutation, setEggMutation] = useState<MutationType>('normal');
  const [saving, setSaving] = useState(false);

  // Draft untuk Tab Akun & State
  const [draftCoins, setDraftCoins] = useState(Math.floor(coins));
  const [draftPearls, setDraftPearls] = useState(Math.floor(pearls));
  const [draftSlots, setDraftSlots] = useState(unlockedSlots);
  const [draftTrophies, setDraftTrophies] = useState(trophies);
  const [draftShopLevel, setDraftShopLevel] = useState<ShopLevel>(shopLevel);
  const [draftPity, setDraftPity] = useState(eggPityCounter);
  const [draftStreak, setDraftStreak] = useState(loginStreak);
  const [draftTheme, setDraftTheme] = useState<RackThemeId>(rackTheme);

  const [players, setPlayers] = useState<AdminPlayerRow[]>([]);
  const [totalPlayers, setTotalPlayers] = useState<number | null>(null);
  const [playersError, setPlayersError] = useState<string | null>(null);
  const [playersPartial, setPlayersPartial] = useState(false);
  const [loadingPlayers, setLoadingPlayers] = useState(false);

  useEffect(() => {
    setDraftCoins(Math.floor(coins));
    setDraftPearls(Math.floor(pearls));
    setDraftSlots(unlockedSlots);
    setDraftTrophies(trophies);
    setDraftShopLevel(shopLevel);
    setDraftPity(eggPityCounter);
    setDraftStreak(loginStreak);
    setDraftTheme(rackTheme);
  }, [coins, pearls, unlockedSlots, trophies, shopLevel, eggPityCounter, loginStreak, rackTheme]);

  const loadPlayers = useCallback(async () => {
    setLoadingPlayers(true);
    const res = await fetchAdminPlayers();
    setPlayers(res.players);
    setTotalPlayers(res.totalCount);
    setPlayersError(res.error ?? null);
    setPlayersPartial(Boolean(res.partialSchema));
    setLoadingPlayers(false);
  }, []);

  useEffect(() => {
    if (session?.role === 'admin') {
      loadPlayers();
    }
  }, [session?.role, loadPlayers]);

  if (session?.role !== 'admin') {
    return (
      <div className="overlay" onClick={onClose}>
        <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2><Shield size={18} color="#b8442a" /> Akses Dibatasi</h2>
            <button className="btn-ico" onClick={onClose}><X size={15} /></button>
          </div>
          <div className="mini-muted">Panel ini hanya dapat diakses oleh pengelola.</div>
        </div>
      </div>
    );
  }

  const syncCloudNow = () => {
    if (session?.mode === 'supabase') {
      saveCloudSave(session.id, getSerializableState());
    }
  };

  const pushConfig = async (
    nextWeatherType: WeatherType,
    nextWeatherEndsAt: number,
    nextStartedBy: 'auto' | 'admin',
    nextEventActive: boolean,
    nextBanner: string,
    nextMult: number,
    nextItems: EventShopItem[],
    toastMsg: string
  ) => {
    setSaving(true);
    const nextCfg = {
      weatherType: nextWeatherType,
      weatherEndsAt: nextWeatherEndsAt,
      weatherStartedBy: nextStartedBy,
      eventActive: nextEventActive,
      eventBanner: nextBanner.trim(),
      eventIncomeMult: nextMult,
      eventShopItems: nextItems,
    };
    const res = await updateGlobalEventConfig(nextCfg);
    if (!res.ok) {
      showToast(`Gagal menyimpan: ${res.error}`, 'warn');
    } else {
      applyGlobalEvent(nextCfg);
      setWeatherType(nextWeatherType);
      setEventActive(nextEventActive);
      setEventBanner(nextBanner.trim());
      setEventIncomeMult(nextMult);
      setEventShopItems(nextItems);
      showToast(toastMsg, 'success');
    }
    setSaving(false);
  };

  const applyPreset = (preset: 'rain_mut' | 'moon_2x' | 'golden_3x' | 'nusantara_5x') => {
    const now = Date.now();
    if (preset === 'rain_mut') {
      pushConfig(
        'rain',
        now + 15 * 60_000,
        'admin',
        eventActive,
        eventBanner,
        eventIncomeMult,
        eventShopItems,
        'Preset Hujan Mutasi aktif selama 15 menit!'
      );
    } else if (preset === 'moon_2x') {
      pushConfig(
        'full_moon',
        now + 30 * 60_000,
        'admin',
        true,
        'Bulan Purnama Spesial! Bonus Koin 2× & peluang mutasi meningkat.',
        2,
        eventShopItems,
        'Preset Purnama 2× aktif!'
      );
    } else if (preset === 'golden_3x') {
      pushConfig(
        'golden_hour',
        now + 15 * 60_000,
        'admin',
        true,
        'Golden Hour Flash Event! Panen koin 3× lebih cepat sekarang.',
        3,
        eventShopItems,
        'Preset Golden Hour 3× aktif!'
      );
    } else {
      pushConfig(
        'full_moon',
        now + 30 * 60_000,
        'admin',
        true,
        'Festival Seri Nusantara! Bonus Koin 5× + peluang mutasi Dumbo & Avatar melonjak!',
        5,
        eventShopItems,
        'Festival Seri Nusantara 5× aktif!'
      );
    }
  };

  const handleApplyWeather = () => {
    const endsAt = Date.now() + durationMin * 60_000;
    pushConfig(
      weatherType,
      endsAt,
      'admin',
      eventActive,
      eventBanner,
      eventIncomeMult,
      eventShopItems,
      `Cuaca diatur ke ${WEATHER_CATALOG[weatherType].label} (${durationMin}m).`
    );
  };

  const handleSaveEvent = () => {
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      eventShopItems,
      eventActive
        ? `Event global aktif (${eventIncomeMult}× Koin)!`
        : 'Pengaturan event disimpan (nonaktif).'
    );
  };

  const handleCancelEvent = () => {
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      false,
      eventBanner,
      1,
      eventShopItems,
      'Event global dihentikan. Bonus kembali 1×.'
    );
  };

  const handleResetAllEvent = () => {
    const now = Date.now();
    pushConfig(
      'sunny',
      now + 5 * 60_000,
      'auto',
      false,
      '',
      1,
      eventShopItems,
      'Event, Banner & Cuaca dikembalikan ke normal.'
    );
  };

  const handleAddEventEgg = () => {
    if (!eggLabel.trim() || eggCost < 1) return;
    const newItem: EventShopItem = {
      id: `ev-${Date.now()}`,
      label: eggLabel.trim(),
      costCoins: Math.max(10, Math.round(eggCost)),
      guaranteedRarity: eggRarity,
      forcedMutation: eggMutation !== 'normal' ? eggMutation : undefined,
      active: true,
    };
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      [newItem, ...eventShopItems],
      `"${newItem.label}" ditambahkan ke Toko Telur!`
    );
  };

  const handleToggleEventEgg = (id: string) => {
    const nextItems = eventShopItems.map((item) =>
      item.id === id ? { ...item, active: !item.active } : item
    );
    const target = nextItems.find((i) => i.id === id);
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      nextItems,
      target?.active ? `"${target.label}" diaktifkan.` : `"${target?.label}" dijeda.`
    );
  };

  const handleRemoveEventEgg = (id: string) => {
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      eventShopItems.filter((item) => item.id !== id),
      'Telur event dihapus.'
    );
  };

  const handlePauseAllEggs = () => {
    if (eventShopItems.length === 0) return;
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      eventShopItems.map((i) => ({ ...i, active: false })),
      'Semua Telur Event dijeda.'
    );
  };

  const handleClearAllEggs = () => {
    if (eventShopItems.length === 0) return;
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      [],
      'Semua Telur Event dihapus.'
    );
  };

  const handleSaveStatePatch = () => {
    adminPatchState({
      coins: draftCoins,
      pearls: draftPearls,
      unlockedSlots: draftSlots,
      trophies: draftTrophies,
      shopLevel: draftShopLevel,
      eggPityCounter: draftPity,
      loginStreak: draftStreak,
      rackTheme: draftTheme,
    });
    syncCloudNow();
    showToast('Perubahan state akun disimpan & sinkron Cloud!', 'success');
  };

  const quickAdjustCoins = (delta: number) => {
    const next = Math.max(0, Math.floor(coins) + delta);
    adminPatchState({ coins: next });
    syncCloudNow();
    showToast(`Koin → ${formatCompactId(next)}.`, 'success');
  };

  const quickAdjustPearls = (delta: number) => {
    const next = Math.max(0, Math.floor(pearls) + delta);
    adminPatchState({ pearls: next });
    syncCloudNow();
    showToast(`Mutiara → ${formatCompactId(next)}.`, 'success');
  };

  const toggleAdminAssistant = (mode: 'harvest' | 'water' | 'off') => {
    const now = Date.now();
    if (mode === 'off') {
      adminPatchState({ assistant: { autoHarvestUntil: 0, autoWaterUntil: 0 } });
      syncCloudNow();
      showToast('Asisten Kang Ujang dimatikan.', 'info');
      return;
    }
    adminPatchState({
      assistant: {
        autoHarvestUntil:
          mode === 'harvest'
            ? Math.max(now, assistant.autoHarvestUntil) + 30 * 60_000
            : assistant.autoHarvestUntil,
        autoWaterUntil:
          mode === 'water'
            ? Math.max(now, assistant.autoWaterUntil) + 30 * 60_000
            : assistant.autoWaterUntil,
      },
    });
    syncCloudNow();
    showToast(`Kang Ujang ${mode === 'harvest' ? 'Auto-Panen' : 'Auto-Air'} aktif +30m!`, 'success');
  };

  const activeWeatherMeta = WEATHER_CATALOG[activeWeather.type];
  const activeEggCount = eventShopItems.filter((e) => e.active).length;
  const now = Date.now();

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal adm-shell" onClick={(e) => e.stopPropagation()}>
        {/* Sticky Top Header */}
        <div className="adm-head">
          <div className="adm-head-title">
            <span className="adm-shield-ico">
              <Shield size={18} color="#fffaf0" />
            </span>
            <div>
              <h2>Dashboard Pengelola</h2>
              <div className="adm-head-sub">
                Kelola Event Global, Cuaca, Toko Event & State Akun
              </div>
            </div>
          </div>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {/* Live Status Strip (Always visible + 1-click stop event) */}
        <div className={`adm-status-strip ${globalEvent.eventActive ? 'live' : ''}`}>
          <div className="adm-status-items">
            <span className="adm-status-pill">
              <span className={`adm-dot ${globalEvent.eventActive ? 'on' : ''}`} />
              <b>{globalEvent.eventActive ? `Event ${globalEvent.eventIncomeMult}× Aktif` : 'Event Nonaktif'}</b>
            </span>
            <span className="adm-status-pill">
              Cuaca: <b style={{ color: activeWeatherMeta.color }}>{activeWeatherMeta.label}</b> ({formatRemain(activeWeather.endsAt)})
            </span>
            <span className="adm-status-pill">
              Telur Event: <b>{activeEggCount}</b>
            </span>
            <span className="adm-status-pill">
              Pemain: <b>{totalPlayers !== null ? formatCompactId(totalPlayers) : '...'}</b>
            </span>
          </div>
          {globalEvent.eventActive && (
            <button
              type="button"
              className="btn compact danger"
              disabled={saving}
              onClick={handleCancelEvent}
            >
              <Ban size={13} /> Hentikan Event
            </button>
          )}
        </div>

        {/* Clean 4-Tab Navigation */}
        <div className="adm-tabs">
          <button
            type="button"
            className={`adm-tab ${tab === 'event' ? 'active' : ''}`}
            onClick={() => setTab('event')}
          >
            <Megaphone size={14} /> Event & Cuaca
          </button>
          <button
            type="button"
            className={`adm-tab ${tab === 'shop' ? 'active' : ''}`}
            onClick={() => setTab('shop')}
          >
            <Egg size={14} /> Toko Event
            {activeEggCount > 0 && <span className="adm-tab-count">{activeEggCount}</span>}
          </button>
          <button
            type="button"
            className={`adm-tab ${tab === 'state' ? 'active' : ''}`}
            onClick={() => setTab('state')}
          >
            <Sliders size={14} /> Akun & State
          </button>
          <button
            type="button"
            className={`adm-tab ${tab === 'players' ? 'active' : ''}`}
            onClick={() => setTab('players')}
          >
            <Users size={14} /> Pemain
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="adm-body">
          {/* TAB 1: EVENT & CUACA */}
          {tab === 'event' && (
            <div className="adm-stack">
              {/* Section 1: Global Event Control */}
              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">Event Global & Bonus Koin</div>
                    <div className="adm-panel-desc">
                      Berlaku realtime ke semua pemain. Event tanpa batas waktu berhenti saat kamu klik <b>Batalkan</b> atau <b>Reset</b>.
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`adm-toggle ${eventActive ? 'on' : ''}`}
                    onClick={() => setEventActive((v) => !v)}
                  >
                    <span className="adm-toggle-knob" />
                    <span>{eventActive ? 'AKTIF' : 'MATI'}</span>
                  </button>
                </div>

                <div className="adm-field">
                  <span className="adm-label">Pengali Pendapatan Koin</span>
                  <div className="adm-pill-row">
                    {MULT_OPTIONS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`adm-choice-pill ${eventIncomeMult === m ? 'active' : ''}`}
                        onClick={() => setEventIncomeMult(m)}
                      >
                        {m === 1 ? '1× Normal' : `${String(m).replace('.', ',')}×`}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="adm-field">
                  <span className="adm-label">Pesan Banner Pengumuman</span>
                  <input
                    className="select-input"
                    type="text"
                    placeholder="Contoh: Akhir Pekan Juragan! Bonus panen 2× untuk semua toples."
                    value={eventBanner}
                    onChange={(e) => setEventBanner(e.target.value)}
                  />
                </label>

                <div className="adm-preview-box">
                  <span className="adm-preview-tag">Pratinjau Layar Pemain</span>
                  <div className="event-banner" style={{ marginTop: 4, opacity: eventActive ? 1 : 0.5 }}>
                    <Megaphone size={14} color="#5b21b6" />
                    <span>
                      <b>EVENT:</b> {eventBanner.trim() || 'Event Spesial sedang berlangsung!'}
                      {eventIncomeMult > 1 && ` • Bonus ${String(eventIncomeMult).replace('.', ',')}× Koin`}
                    </span>
                  </div>
                </div>

                <div className="adm-panel-foot">
                  <div className="adm-foot-left">
                    <button
                      type="button"
                      className="btn compact danger"
                      disabled={saving || !globalEvent.eventActive}
                      onClick={handleCancelEvent}
                    >
                      <Ban size={13} /> Batalkan Event
                    </button>
                    <button
                      type="button"
                      className="btn compact"
                      disabled={saving}
                      onClick={handleResetAllEvent}
                    >
                      <RotateCcw size={13} /> Reset ke Normal
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn compact emerald"
                    disabled={saving}
                    onClick={handleSaveEvent}
                  >
                    <Check size={13} /> Simpan & Publikasikan
                  </button>
                </div>
              </div>

              {/* Section 2: Weather Control */}
              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">Cuaca Global</div>
                    <div className="adm-panel-desc">
                      Ubah cuaca server dan durasi berlakunya secara langsung.
                    </div>
                  </div>
                </div>

                <div className="adm-weather-grid">
                  {WEATHER_OPTIONS.map((w) => {
                    const meta = WEATHER_CATALOG[w.type];
                    return (
                      <button
                        key={w.type}
                        type="button"
                        className={`adm-weather-card ${weatherType === w.type ? 'active' : ''}`}
                        onClick={() => setWeatherType(w.type)}
                      >
                        <span className="adm-weather-ico" style={{ color: meta.color }}>
                          {w.icon}
                        </span>
                        <span className="adm-weather-name">{meta.label}</span>
                        <span className="adm-weather-sub">{meta.shortEffect}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="adm-panel-foot">
                  <div className="adm-pill-row">
                    {DURATION_OPTIONS.map((d) => (
                      <button
                        key={d.min}
                        type="button"
                        className={`adm-choice-pill sm ${durationMin === d.min ? 'active' : ''}`}
                        onClick={() => setDurationMin(d.min)}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn compact primary"
                    disabled={saving}
                    onClick={handleApplyWeather}
                  >
                    Terapkan Cuaca
                  </button>
                </div>
              </div>

              {/* Section 3: 1-Click Presets */}
              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">Preset Event 1-Klik</div>
                    <div className="adm-panel-desc">
                      Langsung mengaktifkan kombinasi cuaca, banner & multiplier.
                    </div>
                  </div>
                </div>
                <div className="adm-preset-grid">
                  <button type="button" className="adm-preset" disabled={saving} onClick={() => applyPreset('rain_mut')}>
                    <CloudRain size={16} color="#2563eb" />
                    <div>
                      <div className="adm-preset-t">Hujan Mutasi</div>
                      <div className="adm-preset-s">15m • Peluang mutasi naik</div>
                    </div>
                  </button>
                  <button type="button" className="adm-preset" disabled={saving} onClick={() => applyPreset('moon_2x')}>
                    <Moon size={16} color="#7c3aed" />
                    <div>
                      <div className="adm-preset-t">Purnama 2×</div>
                      <div className="adm-preset-s">30m • Event Koin 2×</div>
                    </div>
                  </button>
                  <button type="button" className="adm-preset" disabled={saving} onClick={() => applyPreset('golden_3x')}>
                    <Zap size={16} color="#d97706" />
                    <div>
                      <div className="adm-preset-t">Golden Hour 3×</div>
                      <div className="adm-preset-s">15m • Flash Event 3×</div>
                    </div>
                  </button>
                  <button type="button" className="adm-preset" disabled={saving} onClick={() => applyPreset('nusantara_5x')}>
                    <Sparkles size={16} color="#9333ea" />
                    <div>
                      <div className="adm-preset-t">Festival Nusantara 5×</div>
                      <div className="adm-preset-s">30m • Purnama + Koin 5×</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TOKO EVENT */}
          {tab === 'shop' && (
            <div className="adm-stack">
              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">Tambah Telur Event ke Toko</div>
                    <div className="adm-panel-desc">
                      Muncul di bagian atas Toko Telur & Ikan untuk semua pemain.
                    </div>
                  </div>
                </div>

                <div className="adm-form-grid">
                  <label className="adm-field">
                    <span className="adm-label">Nama Telur</span>
                    <input
                      className="select-input"
                      type="text"
                      placeholder="Contoh: Telur Nusantara Spesial"
                      value={eggLabel}
                      onChange={(e) => setEggLabel(e.target.value)}
                    />
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Harga (Koin)</span>
                    <input
                      className="number-input"
                      type="number"
                      min={10}
                      value={eggCost}
                      onChange={(e) => setEggCost(Number(e.target.value))}
                    />
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Jaminan Rarity</span>
                    <select
                      className="select-input"
                      value={eggRarity}
                      onChange={(e) => setEggRarity(e.target.value as Rarity)}
                    >
                      {(['common', 'uncommon', 'rare', 'epic', 'mythic'] as Rarity[]).map((r) => (
                        <option key={r} value={r}>
                          Pasti {RARITY_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Mutasi Khusus</span>
                    <select
                      className="select-input"
                      value={eggMutation}
                      onChange={(e) => setEggMutation(e.target.value as MutationType)}
                    >
                      {(['normal', 'iridescent', 'albino', 'biolum'] as MutationType[]).map((m) => (
                        <option key={m} value={m}>
                          {MUTATION_LABELS[m]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="adm-panel-foot" style={{ justifyContent: 'flex-end' }}>
                  <button type="button" className="btn compact amber" disabled={saving} onClick={handleAddEventEgg}>
                    <Plus size={14} /> Tambah ke Toko Telur
                  </button>
                </div>
              </div>

              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">Daftar Telur Event ({eventShopItems.length})</div>
                    <div className="adm-panel-desc">Jeda sementara atau hapus permanen dari Toko.</div>
                  </div>
                  {eventShopItems.length > 0 && (
                    <div className="adm-foot-left">
                      <button type="button" className="btn compact" disabled={saving} onClick={handlePauseAllEggs}>
                        <Pause size={12} /> Jeda Semua
                      </button>
                      <button type="button" className="btn compact danger" disabled={saving} onClick={handleClearAllEggs}>
                        <Trash2 size={12} /> Hapus Semua
                      </button>
                    </div>
                  )}
                </div>

                {eventShopItems.length === 0 ? (
                  <div className="adm-empty">Belum ada Telur Event di Toko.</div>
                ) : (
                  <div className="adm-list">
                    {eventShopItems.map((item) => (
                      <div
                        className="adm-list-row"
                        key={item.id}
                        style={{
                          background: item.active ? RARITY_BG[item.guaranteedRarity] : 'var(--paper)',
                          borderColor: item.active ? RARITY_BORDER[item.guaranteedRarity] : 'rgba(60,40,27,0.28)',
                          opacity: item.active ? 1 : 0.65,
                        }}
                      >
                        <div className="adm-list-info">
                          <div className="adm-list-title">
                            <Egg size={14} color="#6d28d9" />
                            <span>{item.label}</span>
                            <span className={`chip ${item.active ? 'purple' : ''}`}>
                              {item.active ? 'Aktif' : 'Dijeda'}
                            </span>
                          </div>
                          <div className="adm-list-sub">
                            {RARITY_LABELS[item.guaranteedRarity]}
                            {item.forcedMutation ? ` • ${MUTATION_LABELS[item.forcedMutation]}` : ''} •{' '}
                            <b>{formatCompactId(item.costCoins)} Koin</b>
                          </div>
                        </div>
                        <div className="adm-list-actions">
                          <button
                            type="button"
                            className="btn compact"
                            disabled={saving}
                            onClick={() => handleToggleEventEgg(item.id)}
                          >
                            {item.active ? <><Pause size={12} /> Jeda</> : <><Play size={12} /> Aktifkan</>}
                          </button>
                          <button
                            type="button"
                            className="btn-ico sm danger"
                            title="Hapus permanen"
                            disabled={saving}
                            onClick={() => handleRemoveEventEgg(item.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: AKUN & STATE */}
          {tab === 'state' && (
            <div className="adm-stack">
              {/* Quick Currency Panel */}
              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">
                      <Coins size={15} color="#b45309" /> Saldo Cepat Akunmu
                    </div>
                    <div className="adm-panel-desc">
                      Klik tombol tambah langsung berlaku & tersimpan otomatis ke Cloud.
                    </div>
                  </div>
                </div>

                <div className="adm-quick-bar">
                  <div className="adm-quick-row">
                    <span className="adm-quick-label">
                      Koin: <b>{formatCompactId(coins)}</b>
                    </span>
                    <div className="adm-pill-row">
                      <button type="button" className="btn compact amber" onClick={() => quickAdjustCoins(10_000)}>+10 rb</button>
                      <button type="button" className="btn compact amber" onClick={() => quickAdjustCoins(100_000)}>+100 rb</button>
                      <button type="button" className="btn compact amber" onClick={() => quickAdjustCoins(1_000_000)}>+1 jt</button>
                    </div>
                  </div>
                  <div className="adm-quick-row">
                    <span className="adm-quick-label">
                      Mutiara: <b>{formatCompactId(pearls)}</b>
                    </span>
                    <div className="adm-pill-row">
                      <button type="button" className="btn compact primary" onClick={() => quickAdjustPearls(25)}>+25</button>
                      <button type="button" className="btn compact primary" onClick={() => quickAdjustPearls(100)}>+100</button>
                      <button type="button" className="btn compact primary" onClick={() => quickAdjustPearls(500)}>+500</button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Editable State Form */}
              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">
                      <Store size={15} color="#1e6b52" /> Ubah State Progres & Beta 1.2
                    </div>
                    <div className="adm-panel-desc">
                      Sesuaikan nilai di bawah lalu klik <b>Simpan Perubahan Akun</b>.
                    </div>
                  </div>
                </div>

                <div className="adm-form-grid">
                  <label className="adm-field">
                    <span className="adm-label">Koin ({formatCompactId(draftCoins)})</span>
                    <input
                      className="number-input"
                      type="number"
                      min={0}
                      value={draftCoins}
                      onChange={(e) => setDraftCoins(Number(e.target.value))}
                    />
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Mutiara ({formatCompactId(draftPearls)})</span>
                    <input
                      className="number-input"
                      type="number"
                      min={0}
                      value={draftPearls}
                      onChange={(e) => setDraftPearls(Number(e.target.value))}
                    />
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Slot Toples (2–{MAX_SLOTS})</span>
                    <input
                      className="number-input"
                      type="number"
                      min={2}
                      max={MAX_SLOTS}
                      value={draftSlots}
                      onChange={(e) => setDraftSlots(Number(e.target.value))}
                    />
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Level Toko</span>
                    <select
                      className="select-input"
                      value={draftShopLevel}
                      onChange={(e) => setDraftShopLevel(Number(e.target.value) as ShopLevel)}
                    >
                      {([1, 2, 3] as ShopLevel[]).map((lvl) => (
                        <option key={lvl} value={lvl}>
                          Lv.{lvl} — {SHOP_LEVELS[lvl].name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Pity Telur (0–{EGG_PITY_THRESHOLD - 1})</span>
                    <input
                      className="number-input"
                      type="number"
                      min={0}
                      max={EGG_PITY_THRESHOLD - 1}
                      value={draftPity}
                      onChange={(e) => setDraftPity(Number(e.target.value))}
                    />
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Tema Rak</span>
                    <select
                      className="select-input"
                      value={draftTheme}
                      onChange={(e) => setDraftTheme(e.target.value as RackThemeId)}
                    >
                      {RACK_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Piala Kontes</span>
                    <input
                      className="number-input"
                      type="number"
                      min={0}
                      value={draftTrophies}
                      onChange={(e) => setDraftTrophies(Number(e.target.value))}
                    />
                  </label>
                  <label className="adm-field">
                    <span className="adm-label">Absen Streak (0–7)</span>
                    <input
                      className="number-input"
                      type="number"
                      min={0}
                      max={7}
                      value={draftStreak}
                      onChange={(e) => setDraftStreak(Number(e.target.value))}
                    />
                  </label>
                </div>

                <div className="adm-panel-foot" style={{ justifyContent: 'flex-end' }}>
                  <button type="button" className="btn compact emerald" onClick={handleSaveStatePatch}>
                    <Check size={13} /> Simpan Perubahan Akun
                  </button>
                </div>
              </div>

              {/* Instant Actions Panel */}
              <div className="adm-panel">
                <div className="adm-panel-head">
                  <div>
                    <div className="adm-panel-title">
                      <UserCheck size={15} color="#235789" /> Aksi Instan (Langsung Berlaku)
                    </div>
                  </div>
                </div>

                <div className="adm-quick-bar">
                  <div className="adm-quick-row">
                    <span className="adm-quick-label">
                      Kang Ujang
                      <small>
                        Panen: {now < assistant.autoHarvestUntil ? formatRemain(assistant.autoHarvestUntil) : 'Off'} • Air:{' '}
                        {now < assistant.autoWaterUntil ? formatRemain(assistant.autoWaterUntil) : 'Off'}
                      </small>
                    </span>
                    <div className="adm-pill-row">
                      <button type="button" className="btn compact emerald" onClick={() => toggleAdminAssistant('harvest')}>+30m Panen</button>
                      <button type="button" className="btn compact primary" onClick={() => toggleAdminAssistant('water')}>+30m Air</button>
                      <button type="button" className="btn compact" onClick={() => toggleAdminAssistant('off')}>Matikan</button>
                    </div>
                  </div>

                  <div className="adm-quick-row">
                    <span className="adm-quick-label">Restok Paksa</span>
                    <div className="adm-pill-row">
                      <button type="button" className="btn compact" onClick={() => adminForceRestock('fish')}>
                        <RefreshCw size={12} /> Toko Ikan
                      </button>
                      <button type="button" className="btn compact" onClick={() => adminForceRestock('equip')}>
                        <RefreshCw size={12} /> Toko Alat
                      </button>
                      <button type="button" className="btn compact amber" onClick={() => adminForceRestock('both')}>
                        <RefreshCw size={12} /> Semua
                      </button>
                    </div>
                  </div>

                  <div className="adm-quick-row">
                    <span className="adm-quick-label">Event Mini & Harian</span>
                    <div className="adm-pill-row">
                      <button type="button" className="btn compact amber" onClick={() => adminSpawnMiniEvent('golden_bubble')}>
                        <Sparkles size={12} /> Gelembung Emas
                      </button>
                      <button type="button" className="btn compact primary" onClick={() => adminSpawnMiniEvent('collector_egg')}>
                        Kolektor Telur
                      </button>
                      <button type="button" className="btn compact emerald" onClick={() => adminSpawnMiniEvent('collector_buy')}>
                        Kolektor Pembeli
                      </button>
                      <button type="button" className="btn compact" onClick={adminResetDailyOrders}>
                        <RotateCcw size={12} /> Reset Misi
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PEMAIN */}
          {tab === 'players' && (
            <div className="adm-panel">
              <div className="adm-panel-head">
                <div>
                  <div className="adm-panel-title">Direktori Pemain ({totalPlayers ?? 0})</div>
                  <div className="adm-panel-desc">Menampilkan 15 akun terakhir yang aktif sinkron ke Cloud.</div>
                </div>
                <button
                  type="button"
                  className="btn compact"
                  disabled={loadingPlayers}
                  onClick={loadPlayers}
                >
                  <RefreshCw size={12} /> {loadingPlayers ? 'Memuat...' : 'Segarkan'}
                </button>
              </div>

              {playersPartial && (
                <div className="mini-muted" style={{ background: '#fef3c7', padding: '6px 9px', borderRadius: 8, border: '1.5px solid var(--amber-lo)' }}>
                  Statistik detail (Koin, Lv Toko, Piala) belum muncul karena migrasi SQL Beta 1.1 &amp; 1.2 belum dijalankan di Supabase.
                </div>
              )}

              {players.length === 0 ? (
                <div className="adm-empty">
                  {playersError
                    ? `Gagal memuat pemain: ${playersError}`
                    : 'Belum ada data pemain terbaca.'}
                </div>
              ) : (
                <div className="adm-list">
                  {players.map((p) => (
                    <div className="adm-list-row" key={p.id}>
                      <div className="adm-player-left">
                        <span className="adm-avatar">
                          {(p.username || 'J').slice(0, 1).toUpperCase()}
                        </span>
                        <div className="adm-list-info">
                          <div className="adm-list-title">
                            <span>{p.username}</span>
                            <span className={`chip ${p.role === 'admin' ? 'purple' : ''}`}>
                              {p.role === 'admin' ? 'Admin' : 'Pemain'}
                            </span>
                          </div>
                          {!playersPartial && (
                            <div className="adm-list-sub">
                              <b>{formatCompactId(p.coins ?? 0)} Koin</b> • Lv.{p.shop_level ?? 1} •{' '}
                              {p.collection_count ?? 1} Koleksi • {p.trophies ?? 0} Piala
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="mini-muted">{formatDateShort(p.updated_at)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
