import React, { useState } from 'react';
import {
  CloudRain,
  Egg,
  Flame,
  Megaphone,
  Moon,
  Plus,
  Shield,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { MUTATION_LABELS, RARITY_LABELS, WEATHER_CATALOG } from '../data/catalog';
import { updateGlobalEventConfig } from '../services/cloudService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { useGameStore } from '../store/useGameStore';
import { EventShopItem, MutationType, Rarity, WeatherType } from '../types/game';

interface AdminModalProps {
  onClose: () => void;
}

const WEATHER_OPTIONS: { type: WeatherType; icon: React.ReactNode }[] = [
  { type: 'sunny', icon: <Sun size={14} /> },
  { type: 'rain', icon: <CloudRain size={14} /> },
  { type: 'full_moon', icon: <Moon size={14} /> },
  { type: 'golden_hour', icon: <Flame size={14} /> },
];

export const AdminModal: React.FC<AdminModalProps> = ({ onClose }) => {
  const session = useGameStore((s) => s.session);
  const globalEvent = useGameStore((s) => s.globalEvent);
  const activeWeather = useGameStore((s) => s.activeWeather);
  const applyGlobalEvent = useGameStore((s) => s.applyGlobalEvent);
  const showToast = useGameStore((s) => s.showToast);

  const [weatherType, setWeatherType] = useState<WeatherType>(activeWeather.type);
  const [durationMin, setDurationMin] = useState(5);

  const [eventActive, setEventActive] = useState(globalEvent.eventActive);
  const [eventBanner, setEventBanner] = useState(globalEvent.eventBanner);
  const [eventIncomeMult, setEventIncomeMult] = useState(globalEvent.eventIncomeMult);
  const [eventShopItems, setEventShopItems] = useState<EventShopItem[]>(globalEvent.eventShopItems);

  const [eggLabel, setEggLabel] = useState('Telur Event Mythic');
  const [eggCost, setEggCost] = useState(1200);
  const [eggRarity, setEggRarity] = useState<Rarity>('epic');
  const [eggMutation, setEggMutation] = useState<MutationType>('normal');
  const [saving, setSaving] = useState(false);

  if (session?.role !== 'admin') {
    return (
      <div className="overlay" onClick={onClose}>
        <div className="modal" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2><Shield size={18} color="#b8442a" /> Akses Ditolak</h2>
            <button className="btn-ico" onClick={onClose}><X size={15} /></button>
          </div>
          <div className="mini-muted">Halaman ini khusus akun dengan role Admin.</div>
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
      showToast(`Gagal simpan ke Supabase: ${res.error}`, 'warn');
    } else {
      applyGlobalEvent(nextCfg);
      showToast(toastMsg, 'success');
    }
    setSaving(false);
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
      `Cuaca global diatur ke ${WEATHER_CATALOG[weatherType].label} (${durationMin} menit)!`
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
        ? `Event global aktif (${eventIncomeMult}x Koin)!`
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
    setEventShopItems(nextItems);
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

  const handleRemoveEventEgg = (id: string) => {
    const nextItems = eventShopItems.filter((item) => item.id !== id);
    setEventShopItems(nextItems);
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

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Shield size={19} color="#6d28d9" /> Admin Panel
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className={`chip ${isSupabaseConfigured ? 'cyan' : 'amber'}`}>
              {isSupabaseConfigured ? 'Live Realtime' : 'Mode Lokal'}
            </span>
            <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* 1. Kontrol Cuaca Global */}
        <div className="section-label">1. Kontrol Cuaca Global</div>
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
              style={{ maxWidth: 160 }}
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
              Terapkan Cuaca
            </button>
          </div>
        </div>

        {/* 2. Event Global & Multiplier */}
        <div className="section-label">2. Event Global & Banner Pengumuman</div>
        <div className="admin-card">
          <div className="admin-row">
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
              style={{ maxWidth: 150 }}
              value={eventIncomeMult}
              onChange={(e) => setEventIncomeMult(Number(e.target.value))}
            >
              <option value={1}>Koin 1x (Normal)</option>
              <option value={1.5}>Koin 1.5x</option>
              <option value={2}>Koin 2x</option>
              <option value={3}>Koin 3x</option>
            </select>
          </div>
          <div className="admin-row">
            <input
              className="select-input"
              type="text"
              placeholder="Contoh: Event Malam Minggu! Koin 2x + Telur Mythic hadir di Toko!"
              value={eventBanner}
              onChange={(e) => setEventBanner(e.target.value)}
            />
            <button className="btn compact emerald" disabled={saving} onClick={handleSaveEventBanner}>
              <Megaphone size={13} /> Simpan Event
            </button>
          </div>
        </div>

        {/* 3. Telur Spesial Event di Toko */}
        <div className="section-label">3. Telur Event di Toko Telur</div>
        <div className="admin-card">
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

          {eventShopItems.length > 0 && (
            <div className="admin-egg-list">
              {eventShopItems.map((item) => (
                <div className="admin-egg-row" key={item.id}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Egg size={14} color="#6d28d9" />
                    <span style={{ fontWeight: 800, fontSize: '0.78rem' }}>{item.label}</span>
                    <span className="mini-muted">
                      ({RARITY_LABELS[item.guaranteedRarity]}
                      {item.forcedMutation ? ` • ${MUTATION_LABELS[item.forcedMutation]}` : ''} •{' '}
                      {item.costCoins.toLocaleString('id-ID')} Koin)
                    </span>
                  </div>
                  <button
                    className="btn-ico xs danger"
                    title="Hapus dari Toko"
                    onClick={() => handleRemoveEventEgg(item.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
