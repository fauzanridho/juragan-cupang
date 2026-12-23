import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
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

type AdminTab = 'weather' | 'event' | 'shop' | 'state' | 'players';

const WEATHER_OPTIONS: { type: WeatherType; icon: React.ReactNode }[] = [
  { type: 'sunny', icon: <Sun size={15} /> },
  { type: 'rain', icon: <CloudRain size={15} /> },
  { type: 'full_moon', icon: <Moon size={15} /> },
  { type: 'golden_hour', icon: <Flame size={15} /> },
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

  const [tab, setTab] = useState<AdminTab>('weather');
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

  // State controls draft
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
      showToast(`Gagal menyimpan perubahan: ${res.error}`, 'warn');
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

  const applyPreset = (preset: 'rain_mut' | 'moon_2x' | 'golden_3x' | 'nusantara_5x' | 'cancel_event' | 'reset') => {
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
        'Preset Bulan Purnama 2× aktif selama 30 menit!'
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
        'Preset Golden Hour 3× aktif selama 15 menit!'
      );
    } else if (preset === 'nusantara_5x') {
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
    } else if (preset === 'cancel_event') {
      pushConfig(
        activeWeather.type,
        activeWeather.endsAt,
        activeWeather.startedBy ?? 'auto',
        false,
        eventBanner,
        1,
        eventShopItems,
        'Event global dibatalkan! Bonus kembali ke normal (1×).'
      );
    } else {
      pushConfig(
        'sunny',
        now + 5 * 60_000,
        'auto',
        false,
        '',
        1,
        eventShopItems.map((i) => ({ ...i, active: false })),
        'Semua Event, Banner, Telur Event & Cuaca direset ke normal.'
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
      `Cuaca global diatur ke ${WEATHER_CATALOG[weatherType].label} (${durationMin} menit).`
    );
  };

  const handleSaveEventBanner = () => {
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
        : 'Event global dinonaktifkan.'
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
      'Event global dihentikan (Cancel Event).'
    );
  };

  const handleResetEvent = () => {
    const now = Date.now();
    pushConfig(
      'sunny',
      now + 5 * 60_000,
      'auto',
      false,
      '',
      1,
      eventShopItems,
      'Event, Banner & Cuaca direset ke default.'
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
    const nextItems = [newItem, ...eventShopItems];
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      nextItems,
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
      target?.active ? `"${target.label}" diaktifkan kembali.` : `"${target?.label}" dijeda sementara.`
    );
  };

  const handleRemoveEventEgg = (id: string) => {
    const nextItems = eventShopItems.filter((item) => item.id !== id);
    pushConfig(
      activeWeather.type,
      activeWeather.endsAt,
      activeWeather.startedBy ?? 'auto',
      eventActive,
      eventBanner,
      eventIncomeMult,
      nextItems,
      'Telur event dihapus dari Toko.'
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
      'Semua Telur Event dijeda sementara.'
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
      'Semua Telur Event dihapus dari Toko.'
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
    showToast('State akun diperbarui & disinkronkan ke Cloud!', 'success');
  };

  const quickAdjustCoins = (delta: number) => {
    const next = Math.max(0, Math.floor(coins) + delta);
    adminPatchState({ coins: next });
    syncCloudNow();
    showToast(`Koin diatur ke ${formatCompactId(next)}.`, 'success');
  };

  const quickAdjustPearls = (delta: number) => {
    const next = Math.max(0, Math.floor(pearls) + delta);
    adminPatchState({ pearls: next });
    syncCloudNow();
    showToast(`Mutiara diatur ke ${formatCompactId(next)}.`, 'success');
  };

  const toggleAdminAssistant = (mode: 'harvest' | 'water' | 'off') => {
    const now = Date.now();
    if (mode === 'off') {
      adminPatchState({ assistant: { autoHarvestUntil: 0, autoWaterUntil: 0 } });
      syncCloudNow();
      showToast('Asisten Kang Ujang dinonaktifkan.', 'info');
      return;
    }
    const next = {
      autoHarvestUntil:
        mode === 'harvest'
          ? Math.max(now, assistant.autoHarvestUntil) + 30 * 60_000
          : assistant.autoHarvestUntil,
      autoWaterUntil:
        mode === 'water'
          ? Math.max(now, assistant.autoWaterUntil) + 30 * 60_000
          : assistant.autoWaterUntil,
    };
    adminPatchState({ assistant: next });
    syncCloudNow();
    showToast(`Kang Ujang ${mode === 'harvest' ? 'Auto-Panen' : 'Auto-Air'} +30m aktif!`, 'success');
  };

  const activeWeatherMeta = WEATHER_CATALOG[activeWeather.type];
  const activeEggCount = eventShopItems.filter((e) => e.active).length;
  const now = Date.now();

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal admin-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Shield size={19} color="#6d28d9" /> Panel Pengelola
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className={`chip ${globalEvent.eventActive ? 'purple' : ''}`}>
              {globalEvent.eventActive ? `Event ${globalEvent.eventIncomeMult}×` : 'Standby'}
            </span>
            <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Live KPI Strip */}
        <div className="admin-kpi-grid">
          <div className="admin-kpi">
            <span className="admin-kpi-label">Cuaca Aktif</span>
            <span className="admin-kpi-val" style={{ color: activeWeatherMeta.color }}>
              {activeWeatherMeta.label}
            </span>
            <span className="admin-kpi-sub">
              Sisa {formatRemain(activeWeather.endsAt)} •{' '}
              {activeWeather.startedBy === 'admin' ? 'Admin' : 'Auto'}
            </span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Bonus Event</span>
            <span className="admin-kpi-val">
              {globalEvent.eventActive ? `${globalEvent.eventIncomeMult}× Koin` : 'Normal (1×)'}
            </span>
            <span className="admin-kpi-sub">
              {globalEvent.eventActive ? 'Manual / Tanpa batas' : 'Tidak ada event'}
            </span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Telur Event</span>
            <span className="admin-kpi-val">
              {activeEggCount} / {eventShopItems.length}
            </span>
            <span className="admin-kpi-sub">Aktif di Toko Ikan</span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Pemain</span>
            <span className="admin-kpi-val">
              {totalPlayers !== null ? formatCompactId(totalPlayers) : '...'}
            </span>
            <span className="admin-kpi-sub">Akun terdaftar</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="tab-row">
          <button
            type="button"
            className={`tab-btn ${tab === 'weather' ? 'active' : ''}`}
            onClick={() => setTab('weather')}
          >
            <CloudRain size={13} /> Cuaca & Preset
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'event' ? 'active' : ''}`}
            onClick={() => setTab('event')}
          >
            <Megaphone size={13} /> Event & Banner
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'shop' ? 'active' : ''}`}
            onClick={() => setTab('shop')}
          >
            <Egg size={13} /> Toko Event ({eventShopItems.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'state' ? 'active' : ''}`}
            onClick={() => setTab('state')}
          >
            <Sliders size={13} /> Kontrol State
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'players' ? 'active' : ''}`}
            onClick={() => setTab('players')}
          >
            <Users size={13} /> Pemain
          </button>
        </div>

        {/* TAB 1: CUACA & PRESET */}
        {tab === 'weather' && (
          <div className="admin-tab-body">
            <div className="section-label" style={{ marginTop: 2 }}>
              Preset Cepat 1-Klik
            </div>
            <div className="admin-presets-grid">
              <button
                type="button"
                className="admin-preset-btn"
                disabled={saving}
                onClick={() => applyPreset('rain_mut')}
              >
                <span className="admin-preset-head">
                  <CloudRain size={14} color="#2563eb" /> Hujan Mutasi
                </span>
                <span className="admin-preset-sub">15m • Peluang mutasi naik</span>
              </button>
              <button
                type="button"
                className="admin-preset-btn"
                disabled={saving}
                onClick={() => applyPreset('moon_2x')}
              >
                <span className="admin-preset-head">
                  <Moon size={14} color="#7c3aed" /> Purnama 2×
                </span>
                <span className="admin-preset-sub">30m • Event Koin 2× + Banner</span>
              </button>
              <button
                type="button"
                className="admin-preset-btn"
                disabled={saving}
                onClick={() => applyPreset('golden_3x')}
              >
                <span className="admin-preset-head">
                  <Zap size={14} color="#d97706" /> Golden 3×
                </span>
                <span className="admin-preset-sub">15m • Flash Event Koin 3×</span>
              </button>
              <button
                type="button"
                className="admin-preset-btn"
                disabled={saving}
                onClick={() => applyPreset('nusantara_5x')}
              >
                <span className="admin-preset-head">
                  <Sparkles size={14} color="#9333ea" /> Festival Nusantara 5×
                </span>
                <span className="admin-preset-sub">30m • Purnama + Koin 5×</span>
              </button>
              <button
                type="button"
                className="admin-preset-btn reset"
                disabled={saving || !globalEvent.eventActive}
                onClick={() => applyPreset('cancel_event')}
              >
                <span className="admin-preset-head">
                  <Ban size={14} color="#b8442a" /> Batalkan Event
                </span>
                <span className="admin-preset-sub">Matikan event aktif & multiplier 1×</span>
              </button>
              <button
                type="button"
                className="admin-preset-btn reset"
                disabled={saving}
                onClick={() => applyPreset('reset')}
              >
                <span className="admin-preset-head">
                  <RotateCcw size={14} color="#b8442a" /> Reset Semua
                </span>
                <span className="admin-preset-sub">Cerah Auto • Hapus Banner & Jeda Telur</span>
              </button>
            </div>

            <div className="section-label">Pengaturan Cuaca Kustom</div>
            <div className="admin-card">
              <div className="admin-weather-grid">
                {WEATHER_OPTIONS.map((w) => {
                  const meta = WEATHER_CATALOG[w.type];
                  return (
                    <button
                      key={w.type}
                      type="button"
                      className={`layout-option ${weatherType === w.type ? 'active' : ''}`}
                      onClick={() => setWeatherType(w.type)}
                    >
                      <span style={{ color: meta.color }}>{w.icon}</span>
                      <span className="layout-option-title">{meta.label}</span>
                      <span className="layout-option-desc">{meta.shortEffect}</span>
                    </button>
                  );
                })}
              </div>
              <div className="admin-row">
                <select
                  className="select-input"
                  style={{ maxWidth: 170 }}
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value))}
                >
                  <option value={2}>Durasi 2 menit</option>
                  <option value={5}>Durasi 5 menit</option>
                  <option value={15}>Durasi 15 menit</option>
                  <option value={30}>Durasi 30 menit</option>
                  <option value={60}>Durasi 60 menit</option>
                  <option value={120}>Durasi 2 jam</option>
                </select>
                <button className="btn compact primary" disabled={saving} onClick={handleApplyWeather}>
                  Terapkan Cuaca ke Semua Pemain
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EVENT & BANNER */}
        {tab === 'event' && (
          <div className="admin-tab-body">
            <div className="admin-card">
              <div className="admin-row" style={{ justifyContent: 'space-between' }}>
                <label className="demo-admin-check" style={{ margin: 0 }}>
                  <input
                    type="checkbox"
                    checked={eventActive}
                    onChange={(e) => setEventActive(e.target.checked)}
                  />
                  <span><b>Aktifkan Event Global</b></span>
                </label>
                <select
                  className="select-input"
                  style={{ maxWidth: 165 }}
                  value={eventIncomeMult}
                  onChange={(e) => setEventIncomeMult(Number(e.target.value))}
                >
                  <option value={1}>Koin 1× (Normal)</option>
                  <option value={1.5}>Koin 1,5×</option>
                  <option value={2}>Koin 2×</option>
                  <option value={3}>Koin 3×</option>
                  <option value={5}>Koin 5×</option>
                  <option value={10}>Koin 10×</option>
                </select>
              </div>

              <label className="welcome-field">
                <span>Teks Pengumuman Banner</span>
                <input
                  className="select-input"
                  type="text"
                  placeholder="Contoh: Akhir Pekan Juragan! Semua toples bonus koin 2×."
                  value={eventBanner}
                  onChange={(e) => setEventBanner(e.target.value)}
                />
              </label>

              <div className="mini-muted">
                Event tanpa batas waktu akan terus aktif hingga kamu klik <b>Batalkan Event</b> atau <b>Reset Event</b>.
              </div>

              <div className="section-label" style={{ margin: '2px 0 0' }}>
                Pratinjau Banner di Layar Pemain
              </div>
              <div className="event-banner" style={{ marginTop: 0, opacity: eventActive ? 1 : 0.55 }}>
                <Megaphone size={15} color="#5b21b6" />
                <span>
                  <b>EVENT:</b> {eventBanner.trim() || 'Event Spesial sedang berlangsung!'}
                  {eventIncomeMult > 1 && ` • Bonus ${eventIncomeMult}× Koin`}
                </span>
              </div>

              <div className="admin-row" style={{ justifyContent: 'space-between', marginTop: 4 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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
                    onClick={handleResetEvent}
                  >
                    <RotateCcw size={13} /> Reset Event
                  </button>
                </div>
                <button className="btn compact emerald" disabled={saving} onClick={handleSaveEventBanner}>
                  <Sparkles size={13} /> Simpan & Publikasikan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: TOKO EVENT */}
        {tab === 'shop' && (
          <div className="admin-tab-body">
            <div className="admin-card">
              <div className="section-label" style={{ marginTop: 0 }}>
                Tambah Telur Event Baru
              </div>
              <div className="admin-egg-form">
                <input
                  className="select-input"
                  type="text"
                  placeholder="Nama Telur Event"
                  value={eggLabel}
                  onChange={(e) => setEggLabel(e.target.value)}
                />
                <input
                  className="number-input"
                  type="number"
                  min={10}
                  placeholder="Harga Koin"
                  value={eggCost}
                  onChange={(e) => setEggCost(Number(e.target.value))}
                />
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
                <select
                  className="select-input"
                  value={eggMutation}
                  onChange={(e) => setEggMutation(e.target.value as MutationType)}
                >
                  {(['normal', 'iridescent', 'albino', 'biolum'] as MutationType[]).map((m) => (
                    <option key={m} value={m}>
                      Mutasi: {MUTATION_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-row" style={{ justifyContent: 'space-between' }}>
                <button className="btn compact amber" disabled={saving} onClick={handleAddEventEgg}>
                  <Plus size={14} /> Tambah ke Toko Telur
                </button>
                {eventShopItems.length > 0 && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn compact" disabled={saving} onClick={handlePauseAllEggs}>
                      <Pause size={12} /> Jeda Semua
                    </button>
                    <button className="btn compact danger" disabled={saving} onClick={handleClearAllEggs}>
                      <Trash2 size={12} /> Hapus Semua
                    </button>
                  </div>
                )}
              </div>

              {eventShopItems.length > 0 ? (
                <div className="admin-egg-list">
                  {eventShopItems.map((item) => (
                    <div
                      className="admin-egg-row"
                      key={item.id}
                      style={{ opacity: item.active ? 1 : 0.6 }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                        <Egg size={14} color={item.active ? '#6d28d9' : '#64748b'} />
                        <span style={{ fontWeight: 800, fontSize: '0.79rem' }}>{item.label}</span>
                        <span className={`chip ${item.active ? 'purple' : ''}`}>
                          {item.active ? 'Aktif' : 'Dijeda'}
                        </span>
                        <span className="mini-muted">
                          {RARITY_LABELS[item.guaranteedRarity]}
                          {item.forcedMutation ? ` • ${MUTATION_LABELS[item.forcedMutation]}` : ''} •{' '}
                          {formatCompactId(item.costCoins)} Koin
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          className="btn-ico xs"
                          title={item.active ? 'Jeda sementara' : 'Aktifkan kembali'}
                          disabled={saving}
                          onClick={() => handleToggleEventEgg(item.id)}
                        >
                          {item.active ? <Pause size={12} /> : <Play size={12} />}
                        </button>
                        <button
                          className="btn-ico xs danger"
                          title="Hapus permanen"
                          disabled={saving}
                          onClick={() => handleRemoveEventEgg(item.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mini-muted" style={{ textAlign: 'center', padding: '6px 0' }}>
                  Belum ada Telur Event di Toko.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: KONTROL STATE (SEMUA STATE BETA 1.1 & 1.2) */}
        {tab === 'state' && (
          <div className="admin-tab-body" style={{ gap: 10 }}>
            {/* Quick Currency & Progression */}
            <div className="admin-card">
              <div className="section-label" style={{ marginTop: 0 }}>
                <Coins size={12} style={{ verticalAlign: 'middle' }} /> Saldo & Progres Akun
              </div>
              <div className="admin-row" style={{ gap: 5 }}>
                <button className="btn compact amber" onClick={() => quickAdjustCoins(10_000)}>+10 rb</button>
                <button className="btn compact amber" onClick={() => quickAdjustCoins(100_000)}>+100 rb</button>
                <button className="btn compact amber" onClick={() => quickAdjustCoins(1_000_000)}>+1 jt</button>
                <button className="btn compact primary" onClick={() => quickAdjustPearls(25)}>+25 Mutiara</button>
                <button className="btn compact primary" onClick={() => quickAdjustPearls(100)}>+100 Mutiara</button>
              </div>

              <div className="admin-egg-form" style={{ marginTop: 4 }}>
                <label className="welcome-field">
                  <span>Koin ({formatCompactId(draftCoins)})</span>
                  <input
                    className="number-input"
                    type="number"
                    min={0}
                    value={draftCoins}
                    onChange={(e) => setDraftCoins(Number(e.target.value))}
                  />
                </label>
                <label className="welcome-field">
                  <span>Mutiara ({formatCompactId(draftPearls)})</span>
                  <input
                    className="number-input"
                    type="number"
                    min={0}
                    value={draftPearls}
                    onChange={(e) => setDraftPearls(Number(e.target.value))}
                  />
                </label>
                <label className="welcome-field">
                  <span>Slot Toples (2–{MAX_SLOTS})</span>
                  <input
                    className="number-input"
                    type="number"
                    min={2}
                    max={MAX_SLOTS}
                    value={draftSlots}
                    onChange={(e) => setDraftSlots(Number(e.target.value))}
                  />
                </label>
                <label className="welcome-field">
                  <span>Piala Kontes</span>
                  <input
                    className="number-input"
                    type="number"
                    min={0}
                    value={draftTrophies}
                    onChange={(e) => setDraftTrophies(Number(e.target.value))}
                  />
                </label>
              </div>
            </div>

            {/* Beta 1.2 State Controls */}
            <div className="admin-card">
              <div className="section-label" style={{ marginTop: 0 }}>
                <Store size={12} style={{ verticalAlign: 'middle' }} /> Level Toko, Pity, Streak & Tema
              </div>
              <div className="admin-egg-form">
                <label className="welcome-field">
                  <span>Level Toko</span>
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
                <label className="welcome-field">
                  <span>Pity Telur (0–{EGG_PITY_THRESHOLD - 1})</span>
                  <input
                    className="number-input"
                    type="number"
                    min={0}
                    max={EGG_PITY_THRESHOLD - 1}
                    value={draftPity}
                    onChange={(e) => setDraftPity(Number(e.target.value))}
                  />
                </label>
                <label className="welcome-field">
                  <span>Absen Streak (0–7)</span>
                  <input
                    className="number-input"
                    type="number"
                    min={0}
                    max={7}
                    value={draftStreak}
                    onChange={(e) => setDraftStreak(Number(e.target.value))}
                  />
                </label>
                <label className="welcome-field">
                  <span>Tema Rak</span>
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
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                <button className="btn compact emerald" onClick={handleSaveStatePatch}>
                  <Sparkles size={13} /> Terapkan Perubahan State
                </button>
              </div>
            </div>

            {/* Assistant, Stock Restock & Mini-Events */}
            <div className="admin-card">
              <div className="section-label" style={{ marginTop: 0 }}>
                <UserCheck size={12} style={{ verticalAlign: 'middle' }} /> Asisten, Stok Toko & Mini-Event
              </div>
              <div className="mini-muted">
                Asisten Panen: <b>{now < assistant.autoHarvestUntil ? formatRemain(assistant.autoHarvestUntil) : 'Nonaktif'}</b> •
                Asisten Air: <b>{now < assistant.autoWaterUntil ? formatRemain(assistant.autoWaterUntil) : 'Nonaktif'}</b>
              </div>
              <div className="admin-row" style={{ gap: 6 }}>
                <button className="btn compact emerald" onClick={() => toggleAdminAssistant('harvest')}>
                  +30m Auto-Panen
                </button>
                <button className="btn compact primary" onClick={() => toggleAdminAssistant('water')}>
                  +30m Auto-Air
                </button>
                <button className="btn compact" onClick={() => toggleAdminAssistant('off')}>
                  Matikan Asisten
                </button>
              </div>

              <div className="admin-row" style={{ gap: 6, marginTop: 4 }}>
                <button className="btn compact" onClick={() => adminForceRestock('fish')}>
                  <RefreshCw size={12} /> Restok Toko Ikan
                </button>
                <button className="btn compact" onClick={() => adminForceRestock('equip')}>
                  <RefreshCw size={12} /> Restok Toko Alat
                </button>
                <button className="btn compact amber" onClick={() => adminForceRestock('both')}>
                  <RefreshCw size={12} /> Restok Semua
                </button>
              </div>

              <div className="admin-row" style={{ gap: 6, marginTop: 4 }}>
                <button className="btn compact amber" onClick={() => adminSpawnMiniEvent('golden_bubble')}>
                  <Sparkles size={12} /> Gelembung Emas
                </button>
                <button className="btn compact primary" onClick={() => adminSpawnMiniEvent('collector_egg')}>
                  Kolektor Telur
                </button>
                <button className="btn compact emerald" onClick={() => adminSpawnMiniEvent('collector_buy')}>
                  Kolektor Pembeli
                </button>
                <button className="btn compact" onClick={adminResetDailyOrders}>
                  <RotateCcw size={12} /> Reset Misi & Absen
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PEMAIN */}
        {tab === 'players' && (
          <div className="admin-tab-body">
            <div className="admin-card">
              <div className="admin-row" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>
                  Direktori Pemain Terbaru ({totalPlayers ?? 0} total)
                </span>
                <button
                  className="btn compact"
                  disabled={loadingPlayers}
                  onClick={loadPlayers}
                >
                  <RefreshCw size={12} /> {loadingPlayers ? 'Memuat...' : 'Segarkan'}
                </button>
              </div>

              {players.length > 0 ? (
                <div className="admin-player-list">
                  {players.map((p) => (
                    <div className="admin-player-row" key={p.id}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 800, fontSize: '0.8rem' }}>{p.username}</span>
                          <span className={`chip ${p.role === 'admin' ? 'purple' : ''}`}>
                            {p.role === 'admin' ? 'Admin' : 'Pemain'}
                          </span>
                        </div>
                        <div className="mini-muted">
                          {formatCompactId(p.coins ?? 0)} Koin • Lv.{p.shop_level ?? 1} •{' '}
                          {p.collection_count ?? 1} Koleksi • {p.trophies ?? 0} Piala
                        </div>
                      </div>
                      <span className="mini-muted">{formatDateShort(p.updated_at)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mini-muted" style={{ padding: '6px 0' }}>
                  Belum ada data pemain terbaca. Pastikan migrasi SQL terbaru sudah dijalankan.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
