import React, { useCallback, useEffect, useState } from 'react';
import {
  CloudRain,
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
  Sparkles,
  Sun,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { MUTATION_LABELS, RARITY_LABELS, WEATHER_CATALOG } from '../data/catalog';
import {
  AdminPlayerRow,
  fetchAdminPlayers,
  updateGlobalEventConfig,
} from '../services/cloudService';
import { useGameStore } from '../store/useGameStore';
import { EventShopItem, MutationType, Rarity, WeatherType } from '../types/game';

interface AdminModalProps {
  onClose: () => void;
}

type AdminTab = 'weather' | 'event' | 'shop' | 'players';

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
  const applyGlobalEvent = useGameStore((s) => s.applyGlobalEvent);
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

  const [players, setPlayers] = useState<AdminPlayerRow[]>([]);
  const [totalPlayers, setTotalPlayers] = useState<number | null>(null);
  const [loadingPlayers, setLoadingPlayers] = useState(false);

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

  const applyPreset = (preset: 'rain_mut' | 'moon_2x' | 'golden_3x' | 'reset') => {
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
    } else {
      pushConfig(
        'sunny',
        now + 5 * 60_000,
        'auto',
        false,
        '',
        1,
        eventShopItems,
        'Cuaca & Event dikembalikan ke mode normal.'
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

  const activeWeatherMeta = WEATHER_CATALOG[activeWeather.type];
  const activeEggCount = eventShopItems.filter((e) => e.active).length;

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
              {globalEvent.eventActive ? 'Sedang berlangsung' : 'Tidak ada event'}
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
              {totalPlayers !== null ? totalPlayers.toLocaleString('id-ID') : '...'}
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
                className="admin-preset-btn reset"
                disabled={saving}
                onClick={() => applyPreset('reset')}
              >
                <span className="admin-preset-head">
                  <RotateCcw size={14} color="#b8442a" /> Reset Normal
                </span>
                <span className="admin-preset-sub">Cerah Auto • Matikan Event</span>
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

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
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
              <button className="btn compact amber" disabled={saving} onClick={handleAddEventEgg}>
                <Plus size={14} /> Tambah ke Toko Telur
              </button>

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
                          {item.costCoins.toLocaleString('id-ID')} Koin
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

        {/* TAB 4: PEMAIN */}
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <span style={{ fontWeight: 800, fontSize: '0.8rem' }}>{p.username}</span>
                        <span className={`chip ${p.role === 'admin' ? 'purple' : ''}`}>
                          {p.role === 'admin' ? 'Admin' : 'Pemain'}
                        </span>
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
