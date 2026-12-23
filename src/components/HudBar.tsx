import React from 'react';
import {
  Coins,
  Sparkles,
  Egg,
  Wrench,
  Heart,
  ArrowLeftRight,
  Settings,
  Droplets,
  Sun,
  CloudRain,
  Moon,
  Flame,
  User,
  Shield,
  ScrollText,
  Trophy,
} from 'lucide-react';
import { getTodayDateKey, SHOP_LEVELS, WEATHER_CATALOG } from '../data/catalog';
import { countClaimableAchievements } from '../engine/achievements';
import { getFishIncomePerSec } from '../engine/economy';
import { useGameStore } from '../store/useGameStore';
import { ShopLevel, WeatherType } from '../types/game';
import { formatCompactId, formatRateId } from '../utils/format';

export type ActiveModal =
  | 'fishShop'
  | 'equipShop'
  | 'breed'
  | 'market'
  | 'settings'
  | 'auth'
  | 'admin'
  | 'missions'
  | 'arena'
  | null;

interface HudBarProps {
  onOpenModal: (modal: Exclude<ActiveModal, null>) => void;
}

function WeatherIcon({ type }: { type: WeatherType }) {
  if (type === 'rain') return <CloudRain size={13} />;
  if (type === 'full_moon') return <Moon size={13} />;
  if (type === 'golden_hour') return <Flame size={13} />;
  return <Sun size={13} />;
}

export const HudBar: React.FC<HudBarProps> = ({ onOpenModal }) => {
  const coins = useGameStore((s) => s.coins);
  const pearls = useGameStore((s) => s.pearls);
  const jars = useGameStore((s) => s.jars);
  const storedFish = useGameStore((s) => s.storedFish);
  const unlockedSlots = useGameStore((s) => s.unlockedSlots);
  const tankUpgrades = useGameStore((s) => s.tankUpgrades);
  const collectionLog = useGameStore((s) => s.collectionLog);
  const collectionCount = collectionLog.length;
  const activeWeather = useGameStore((s) => s.activeWeather);
  const globalEvent = useGameStore((s) => s.globalEvent);
  const session = useGameStore((s) => s.session);
  const shopLevel = (useGameStore((s) => s.shopLevel ?? 1) as ShopLevel);
  const equippedTitle = useGameStore((s) => s.equippedTitle ?? null);
  const contestSubmission = useGameStore((s) => s.contestSubmission);
  const totalHarvestedCoins = useGameStore((s) => s.totalHarvestedCoins ?? 0);
  const totalBredCount = useGameStore((s) => s.totalBredCount ?? 0);
  const claimedAchievements = useGameStore((s) => s.claimedAchievements ?? []);
  const dailyOrders = useGameStore((s) => s.dailyOrders ?? []);
  const lastCheckInDate = useGameStore((s) => s.lastCheckInDate ?? '');
  const harvestAll = useGameStore((s) => s.harvestAll);
  const claimableAch = countClaimableAchievements({
    coins,
    unlockedSlots,
    collectionLog,
    jars,
    storedFish,
    contestSubmission,
    totalHarvestedCoins,
    totalBredCount,
    claimedAchievements,
  });
  const hasMissionAlert =
    lastCheckInDate !== getTodayDateKey() ||
    dailyOrders.some((o) => !o.claimed && o.progress >= o.target) ||
    claimableAch > 0;

  const now = Date.now();
  const eventMult = globalEvent.eventActive ? globalEvent.eventIncomeMult : 1;
  const totalRate = jars.reduce(
    (sum, j) =>
      sum +
      getFishIncomePerSec(
        j,
        j.fish,
        tankUpgrades,
        collectionCount,
        now,
        activeWeather.type,
        eventMult,
        shopLevel
      ),
    0
  );
  const totalPending = Math.floor(jars.reduce((sum, j) => sum + j.bubbleBank, 0));

  const wMeta = WEATHER_CATALOG[activeWeather.type];
  const remainSec = Math.max(0, Math.ceil((activeWeather.endsAt - now) / 1000));
  const wTimer = `${Math.floor(remainSec / 60)}:${String(remainSec % 60).padStart(2, '0')}`;

  return (
    <>
      <header className="hud-bar">
        <div className="hud-top-row">
          <div className="brand">
            <img src="/assets/mascot_betta.png" alt="Juragan Cupang" className="brand-logo" />
            <div>
              <div className="brand-title-row"><h1>Juragan Cupang</h1><span className="beta-stamp">BETA</span></div>
              <div className="brand-sub">{SHOP_LEVELS[shopLevel].name}{equippedTitle ? ` • ${equippedTitle}` : ''}</div>
            </div>
          </div>

          <div className="mobile-mute" style={{ gap: 5 }}>
            <button
              className="btn-ico sm mission-btn"
              title="Misi, Daily Login & Achievement"
              aria-label="Misi"
              onClick={() => onOpenModal('missions')}
            >
              <ScrollText size={15} />
              {hasMissionAlert && <span className="notif-dot" />}
            </button>
            <button
              className="btn-ico sm"
              title="Arena Kontes, Leaderboard & Codex"
              aria-label="Arena"
              onClick={() => onOpenModal('arena')}
            >
              <Trophy size={15} color="#b45309" />
            </button>
            {session?.role === 'admin' && (
              <button
                className="btn-ico sm admin-btn"
                title="Admin Panel"
                aria-label="Admin Panel"
                onClick={() => onOpenModal('admin')}
              >
                <Shield size={15} />
              </button>
            )}
            <button
              className={`btn-ico sm ${session ? 'emerald' : ''}`}
              title={session ? `Akun: ${session.username}` : 'Login / Akun'}
              aria-label="Akun"
              onClick={() => onOpenModal('auth')}
            >
              <User size={15} />
            </button>
            <button
              className="btn-ico sm"
              title="Pengaturan"
              aria-label="Pengaturan"
              onClick={() => onOpenModal('settings')}
            >
              <Settings size={15} />
            </button>
          </div>
        </div>

        <div className="currency-group">
          <span className="pill gold" title={`${Math.floor(coins).toLocaleString('id-ID')} Koin`}>
            <Coins size={14} /> {formatCompactId(coins)}
          </span>
          <span className="pill pearl" title={`${Math.floor(pearls).toLocaleString('id-ID')} Mutiara`}>
            <Sparkles size={14} /> {formatCompactId(pearls)}
          </span>
          <span className="pill rate" title={`+${totalRate.toFixed(1)} Koin per detik`}>
            +{formatRateId(totalRate)}/s{eventMult > 1 ? ` (${eventMult}×)` : ''}
          </span>
          <span
            className="pill weather-pill"
            style={{ background: wMeta.bg, color: wMeta.color }}
            title={`Cuaca ${wMeta.label}: ${wMeta.shortEffect}`}
          >
            <WeatherIcon type={activeWeather.type} />
            <span>{wMeta.label}</span>
            <span className="weather-time">{wTimer}</span>
          </span>
        </div>

        {/* Desktop navigation bar */}
        <div className="nav-actions desktop-only">
          <button
            className="btn amber compact"
            title={`Panen +${totalPending.toLocaleString('id-ID')} Koin`}
            disabled={totalPending <= 0}
            onClick={harvestAll}
          >
            <Droplets size={14} /> +{formatCompactId(totalPending)}
          </button>
          <button className="btn primary compact" onClick={() => onOpenModal('fishShop')}>
            <Egg size={14} /> Telur
          </button>
          <button className="btn compact" onClick={() => onOpenModal('equipShop')}>
            <Wrench size={14} /> Alat
          </button>
          <button className="btn compact" onClick={() => onOpenModal('breed')}>
            <Heart size={14} /> Kawin
          </button>
          <button className="btn compact" onClick={() => onOpenModal('market')}>
            <ArrowLeftRight size={14} /> Pasar
          </button>
          <button
            className="btn compact mission-btn"
            title="Daily Order, Daily Login & Achievement"
            onClick={() => onOpenModal('missions')}
          >
            <ScrollText size={14} /> Misi
            {hasMissionAlert && <span className="notif-dot" />}
          </button>
          <button
            className="btn compact"
            title="Kontes Mingguan, Leaderboard & Codex"
            onClick={() => onOpenModal('arena')}
          >
            <Trophy size={14} color="#b45309" /> Arena
          </button>
          {session?.role === 'admin' && (
            <button
              className="btn compact admin-btn"
              title="Panel Pengelola (Event & Cuaca)"
              aria-label="Panel Pengelola"
              onClick={() => onOpenModal('admin')}
            >
              <Shield size={14} /> Admin
            </button>
          )}
          <button
            className={`btn-ico sm ${session ? 'emerald' : ''}`}
            title={session ? `Akun: ${session.username}` : 'Login / Akun'}
            aria-label="Akun"
            onClick={() => onOpenModal('auth')}
          >
            <User size={15} />
          </button>
          <button
            className="btn-ico sm"
            title="Pengaturan"
            aria-label="Pengaturan"
            onClick={() => onOpenModal('settings')}
          >
            <Settings size={15} />
          </button>
        </div>
      </header>

      {/* Mobile thumb-friendly bottom navigation */}
      <nav className="mobile-bottom-nav" aria-label="Menu utama">
        <button className="mob-btn amber" disabled={totalPending <= 0} onClick={harvestAll}>
          <Droplets size={17} />
          <span>
            {totalPending > 0 ? `+${formatCompactId(totalPending, true)}` : 'Panen'}
          </span>
        </button>
        <button className="mob-btn primary" onClick={() => onOpenModal('fishShop')}>
          <Egg size={17} />
          <span>Telur</span>
        </button>
        <button className="mob-btn" onClick={() => onOpenModal('equipShop')}>
          <Wrench size={17} />
          <span>Alat</span>
        </button>
        <button className="mob-btn" onClick={() => onOpenModal('breed')}>
          <Heart size={17} />
          <span>Kawin</span>
        </button>
        <button className="mob-btn" onClick={() => onOpenModal('market')}>
          <ArrowLeftRight size={17} />
          <span>Pasar</span>
        </button>
      </nav>
    </>
  );
};
