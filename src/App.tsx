import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Coins, Droplet, Lock, Megaphone, Sparkles, Utensils, X } from 'lucide-react';
import { AdminModal } from './components/AdminModal';
import { AuthModal } from './components/AuthModal';
import { ActiveModal, HudBar } from './components/HudBar';
import { JarCanvas } from './components/JarCanvas';
import { JarDrawer } from './components/JarDrawer';
import {
  BreedingModal,
  EquipShopModal,
  FishShopModal,
  MarketModal,
} from './components/Modals';
import { RackLayoutMode, SettingsModal } from './components/SettingsModal';
import { EquippedTool, TasHud } from './components/TasHud';
import { ArenaModal } from './components/ArenaModal';
import { MissionsModal } from './components/MissionsModal';
import { TutorialModal } from './components/TutorialModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import {
  getNextSlotCost,
  MAX_SLOTS,
  MUTATION_LABELS,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_COLORS,
  RARITY_LABELS,
} from './data/catalog';
import { getFishIncomePerSec, getJarBubbleCap } from './engine/economy';
import {
  claimLiveMarketPayouts,
  fetchGlobalEventConfig,
  getCurrentSession,
  loadCloudSave,
  saveCloudSave,
  subscribeGlobalEventConfig,
} from './services/cloudService';
import { useGameStore } from './store/useGameStore';
import { Jar } from './types/game';
import { formatCompactId, formatRateId } from './utils/format';

interface FloatPop {
  id: number;
  jarId: string;
  text: string;
}

const LAYOUT_STORAGE_KEY = 'juragan-cupang-layout-v1';

function loadSavedLayout(): RackLayoutMode {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (raw === 'shelf' || raw === 'carousel' || raw === 'compact' || raw === 'dropdown') {
      return raw;
    }
  } catch {
    // Ignore
  }
  return 'compact';
}

function formatAwayDuration(sec: number): string {
  if (sec < 60) return `${sec}d`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  return remM > 0 ? `${h}j ${remM}m` : `${h}j`;
}

export function App() {
  const jars = useGameStore((s) => s.jars);
  const tankUpgrades = useGameStore((s) => s.tankUpgrades);
  const unlockedSlots = useGameStore((s) => s.unlockedSlots);
  const collectionCount = useGameStore((s) => s.collectionLog.length);
  const activeWeather = useGameStore((s) => s.activeWeather);
  const globalEvent = useGameStore((s) => s.globalEvent);
  const session = useGameStore((s) => s.session);
  const rackTheme = useGameStore((s) => s.rackTheme ?? 'teak');
  const shopLevel = useGameStore((s) => s.shopLevel ?? 1);
  const goldenBubble = useGameStore((s) => s.goldenBubble);
  const travelingCollector = useGameStore((s) => s.travelingCollector);
  const tutorialCompleted = useGameStore((s) => s.tutorialCompleted);
  const offlineSummary = useGameStore((s) => s.offlineSummary);
  const selectedJarId = useGameStore((s) => s.selectedJarId);
  const toast = useGameStore((s) => s.toast);
  const tickAll = useGameStore((s) => s.tickAll);
  const selectJar = useGameStore((s) => s.selectJar);
  const harvestJar = useGameStore((s) => s.harvestJar);
  const harvestAll = useGameStore((s) => s.harvestAll);
  const dismissOfflineSummary = useGameStore((s) => s.dismissOfflineSummary);
  const setSession = useGameStore((s) => s.setSession);
  const applyGlobalEvent = useGameStore((s) => s.applyGlobalEvent);
  const hydrateFromCloud = useGameStore((s) => s.hydrateFromCloud);
  const claimMarketPayoutPearls = useGameStore((s) => s.claimMarketPayoutPearls);
  const completeTutorial = useGameStore((s) => s.completeTutorial);
  const getSerializableState = useGameStore((s) => s.getSerializableState);
  const feedJar = useGameStore((s) => s.feedJar);
  const addKetapang = useGameStore((s) => s.addKetapang);
  const changeWater = useGameStore((s) => s.changeWater);
  const triggerFlare = useGameStore((s) => s.triggerFlare);
  const placeFishFromStorage = useGameStore((s) => s.placeFishFromStorage);
  const installJarEquip = useGameStore((s) => s.installJarEquip);
  const installJarDecor = useGameStore((s) => s.installJarDecor);
  const popGoldenBubble = useGameStore((s) => s.popGoldenBubble);
  const acceptCollectorOffer = useGameStore((s) => s.acceptCollectorOffer);
  const dismissCollector = useGameStore((s) => s.dismissCollector);
  const buyNextSlot = useGameStore((s) => s.buyNextSlot);

  const [authChecked, setAuthChecked] = useState(false);
  const [manualTutorial, setManualTutorial] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [layout, setLayout] = useState<RackLayoutMode>(loadSavedLayout);
  const [focusJarIdx, setFocusJarIdx] = useState(0);
  const [equippedTool, setEquippedTool] = useState<EquippedTool>(null);
  const [draggedTool, setDraggedTool] = useState<EquippedTool>(null);
  const [dragOverJarId, setDragOverJarId] = useState<string | null>(null);
  const [pops, setPops] = useState<FloatPop[]>([]);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  const carouselRef = useRef<HTMLDivElement | null>(null);

  // Game tick loop
  useEffect(() => {
    const interval = setInterval(() => {
      tickAll();
    }, 500);
    return () => clearInterval(interval);
  }, [tickAll]);

  // Init Auth session + Global Event Config + Realtime listener
  useEffect(() => {
    let mounted = true;
    getCurrentSession()
      .then(async (sess) => {
        if (!mounted) return;
        if (sess && sess.mode === 'supabase') {
          const cloud = await loadCloudSave(sess.id);
          if (mounted && cloud) {
            hydrateFromCloud(cloud);
          }
          const payout = await claimLiveMarketPayouts();
          if (mounted && payout.ok && payout.netPearls > 0) {
            claimMarketPayoutPearls(payout.netPearls, payout.count, payout.taxPearls);
          }
        }
        if (mounted) {
          setSession(sess);
          setAuthChecked(true);
        }
      })
      .catch(() => {
        if (mounted) setAuthChecked(true);
      });

    fetchGlobalEventConfig().then((cfg) => {
      if (mounted) applyGlobalEvent(cfg);
    });

    const unsub = subscribeGlobalEventConfig((cfg) => {
      if (mounted) applyGlobalEvent(cfg);
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [setSession, applyGlobalEvent, hydrateFromCloud, claimMarketPayoutPearls]);

  // Periodic Cloud Save sync every 30s + segera saat tab ditutup/disembunyikan
  useEffect(() => {
    if (!session || session.mode !== 'supabase') return;
    const flushCloud = () => {
      saveCloudSave(session.id, getSerializableState());
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushCloud();
    };
    const syncInterval = setInterval(flushCloud, 30_000);
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('pagehide', flushCloud);
    return () => {
      clearInterval(syncInterval);
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pagehide', flushCloud);
    };
  }, [session, getSerializableState]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (focusJarIdx >= jars.length) {
      setFocusJarIdx(Math.max(0, jars.length - 1));
    }
  }, [jars.length, focusJarIdx]);

  const handleChangeLayout = (mode: RackLayoutMode) => {
    setLayout(mode);
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, mode);
    } catch {
      // Ignore
    }
  };

  const now = Date.now();
  const activeTool = draggedTool ?? equippedTool;
  const eventMult = globalEvent.eventActive ? globalEvent.eventIncomeMult : 1;

  const isTargetableJar = (jar: Jar, tool: EquippedTool): boolean => {
    if (!tool) return false;
    const isEgg = Boolean(jar.fish?.isEggPending || (jar.fish?.hatchesAt && jar.fish.hatchesAt > now));
    if (tool.type === 'fish') return !jar.fish;
    if (tool.type === 'filter') return !jar.hasFilter;
    if (tool.type === 'ledLight') return !jar.hasLed;
    if (tool.type === 'anubias' || tool.type === 'rasamala' || tool.type === 'lava_rock') {
      return jar.decor !== tool.type;
    }
    if (!jar.fish || isEgg) return false;
    if (tool.type === 'ketapang') return now >= jar.ketapangUntil;
    if (tool.type === 'flare') return tankUpgrades.mirror && now >= jar.flareUntil;
    if (tool.type === 'water') return jar.water < 98;
    return true;
  };

  const applyToolToJar = (jarId: string, tool: NonNullable<EquippedTool>, fromDrop = false) => {
    let ok = false;
    if (tool.type === 'pellet') {
      ok = feedJar(jarId, 'pellet');
      if (ok && useGameStore.getState().inventory.pellet <= 0) setEquippedTool(null);
    } else if (tool.type === 'jentik') {
      ok = feedJar(jarId, 'jentik');
      if (ok && useGameStore.getState().inventory.jentik <= 0) setEquippedTool(null);
    } else if (tool.type === 'ketapang') {
      ok = addKetapang(jarId);
      if (ok && useGameStore.getState().inventory.ketapang <= 0) setEquippedTool(null);
    } else if (tool.type === 'water') {
      ok = changeWater(jarId);
    } else if (tool.type === 'flare') {
      ok = triggerFlare(jarId);
    } else if (tool.type === 'filter') {
      ok = installJarEquip(jarId, 'filter');
      if (ok && useGameStore.getState().inventory.filter <= 0) setEquippedTool(null);
    } else if (tool.type === 'ledLight') {
      ok = installJarEquip(jarId, 'ledLight');
      if (ok && useGameStore.getState().inventory.ledLight <= 0) setEquippedTool(null);
    } else if (tool.type === 'anubias' || tool.type === 'rasamala' || tool.type === 'lava_rock') {
      ok = installJarDecor(jarId, tool.type);
      if (ok && useGameStore.getState().inventory[tool.type] <= 0) setEquippedTool(null);
    } else if (tool.type === 'fish') {
      ok = placeFishFromStorage(tool.fishId, jarId);
      if (ok) setEquippedTool(null);
    }

    if (fromDrop) {
      setDraggedTool(null);
      setDragOverJarId(null);
    }
  };

  const handleJarClick = (jarId: string) => {
    if (equippedTool) {
      applyToolToJar(jarId, equippedTool, false);
      return;
    }

    selectJar(jarId);
    const gained = harvestJar(jarId);
    if (gained > 0) {
      const id = Date.now() + Math.random();
      setPops((prev) => [...prev, { id, jarId, text: `+${formatCompactId(gained, true)}` }]);
      setTimeout(() => {
        setPops((prev) => prev.filter((p) => p.id !== id));
      }, 950);
    }
  };

  const handleJarDrop = (e: React.DragEvent, jarId: string) => {
    e.preventDefault();
    setDragOverJarId(null);
    const raw = e.dataTransfer.getData('application/json');
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as NonNullable<EquippedTool>;
        applyToolToJar(jarId, parsed, true);
        return;
      } catch {
        // fallback ke state draggedTool
      }
    }
    if (draggedTool) {
      applyToolToJar(jarId, draggedTool, true);
    }
  };

  const renderJarCard = (jar: Jar, canvasHeight = 195, hideIndividualShelf = false) => {
    const fish = jar.fish;
    const rate = getFishIncomePerSec(
      jar,
      fish,
      tankUpgrades,
      collectionCount,
      now,
      activeWeather.type,
      eventMult,
      shopLevel
    );
    const cap = getJarBubbleCap(
      jar,
      fish,
      tankUpgrades,
      collectionCount,
      now,
      activeWeather.type,
      eventMult,
      shopLevel
    );
    const pending = Math.floor(jar.bubbleBank);
    const isKetapang = now < jar.ketapangUntil;
    const isFlaring = now < jar.flareUntil;
    const isEgg = Boolean(fish?.isEggPending || (fish?.hatchesAt && fish.hatchesAt > now));
    const needsWater = Boolean(fish && !isEgg && !fish.isListed && jar.water < 35);
    const needsFood = Boolean(fish && !isEgg && !fish.isListed && jar.hunger < 25);
    const jarPops = pops.filter((p) => p.jarId === jar.id);
    const targetable = isTargetableJar(jar, activeTool);
    const isDragOver = dragOverJarId === jar.id && targetable;

    return (
      <div
        key={jar.id}
        className={`jar-card ${selectedJarId === jar.id ? 'selected' : ''} ${
          targetable ? 'drop-ready' : ''
        } ${isDragOver ? 'drop-hover' : ''}`}
        onClick={() => handleJarClick(jar.id)}
        onDragOver={(e) => {
          if (targetable) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (dragOverJarId !== jar.id) setDragOverJarId(jar.id);
          }
        }}
        onDragLeave={() => {
          if (dragOverJarId === jar.id) setDragOverJarId(null);
        }}
        onDrop={(e) => handleJarDrop(e, jar.id)}
      >
        <div className="jar-frame">
          {pending >= 1 && !activeTool && (
            <div
              className="harvest-chip"
              title={`+${pending.toLocaleString('id-ID')} Koin`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}
            >
              <Coins size={11} /> +{formatCompactId(pending, true)}
            </div>
          )}

          {goldenBubble && goldenBubble.jarId === jar.id && !activeTool && (
            <button
              type="button"
              className="golden-bubble-btn"
              title="Klik cepat! Gelembung Emas berhadiah!"
              onClick={(e) => {
                e.stopPropagation();
                popGoldenBubble();
              }}
            >
              <Sparkles size={13} /> +{formatCompactId(goldenBubble.bonusCoins, true)}
            </button>
          )}

          {(needsWater || needsFood) && !activeTool && (
            <div
              className="care-alerts"
              title={`${needsWater ? 'Air keruh (<35%)' : ''}${needsWater && needsFood ? ' & ' : ''}${needsFood ? 'Lapar (<25%)' : ''} — hasil koin 0,4×`}
            >
              {needsWater && (
                <span className="care-dot water" aria-label="Perlu ganti air">
                  <Droplet size={11} />
                </span>
              )}
              {needsFood && (
                <span className="care-dot food" aria-label="Perlu diberi makan">
                  <Utensils size={11} />
                </span>
              )}
            </div>
          )}

          {targetable && (
            <div className="drop-badge">
              {activeTool?.type === 'fish'
                ? 'Taruh di sini'
                : activeTool?.type === 'filter' || activeTool?.type === 'ledLight' || activeTool?.type === 'anubias' || activeTool?.type === 'rasamala' || activeTool?.type === 'lava_rock'
                ? 'Pasang di sini'
                : 'Pakai di sini'}
            </div>
          )}

          {jarPops.map((p) => (
            <div key={p.id} className="float-pop">{p.text}</div>
          ))}

          <JarCanvas
            jar={jar}
            upgrades={tankUpgrades}
            bubbleCap={cap}
            height={canvasHeight}
            weather={activeWeather.type}
          />

          {!fish && (
            <div className="empty-slot-label">
              <span>#{jar.slotIndex + 1}</span>
            </div>
          )}
        </div>

        {!hideIndividualShelf && <div className="wood-shelf" />}

        <div
          className="jar-plaque"
          style={
            fish
              ? {
                  background: RARITY_BG[fish.rarity],
                  borderColor: RARITY_BORDER[fish.rarity],
                }
              : undefined
          }
        >
          <div className="jar-meta">
            <span className="jar-name">
              {fish ? (
                <>
                  <span className="rarity-dot" style={{ background: RARITY_COLORS[fish.rarity] }} />
                  {fish.name}
                  {fish.locked && <Lock size={10} color="#9c590c" style={{ flexShrink: 0 }} />}
                </>
              ) : (
                <span style={{ color: 'var(--ink-soft)' }}>Slot #{jar.slotIndex + 1}</span>
              )}
            </span>
            <span style={{ color: rate > 0 ? 'var(--jade)' : 'var(--ink-soft)', fontWeight: 800 }}>
              {isEgg
                ? fish?.hatchesAt
                  ? `${Math.ceil((fish.hatchesAt - now) / 1000)}s`
                  : 'Telur'
                : fish
                ? `+${formatRateId(rate)}/s`
                : '-'}
            </span>
          </div>

          {fish && !isEgg && (
            <>
              <div className="jar-bars">
                <div className="mini-bar" title={`Air: ${Math.round(jar.water)}%`}>
                  <span style={{ width: `${jar.water}%`, background: needsWater ? '#dc2626' : '#235789' }} />
                </div>
                <div className="mini-bar" title={`Kenyang: ${Math.round(jar.hunger)}%`}>
                  <span style={{ width: `${jar.hunger}%`, background: needsFood ? '#dc2626' : '#d98218' }} />
                </div>
              </div>
              {(isKetapang || isFlaring || jar.hasFilter || jar.hasLed || fish.mutation !== 'normal' || fish.isListed) && (
                <div className="status-chips">
                  {jar.hasFilter && <span className="chip cyan">Filter</span>}
                  {jar.hasLed && <span className="chip amber">LED</span>}
                  {isKetapang && <span className="chip amber">1.5x</span>}
                  {isFlaring && <span className="chip cyan">Flare</span>}
                  {fish.mutation !== 'normal' && (
                    <span className="chip purple">{MUTATION_LABELS[fish.mutation]}</span>
                  )}
                  {fish.isListed && <span className="chip rose">Pasar</span>}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  const renderLockedCard = (compact = false) =>
    unlockedSlots < MAX_SLOTS ? (
      <button
        key="locked-slot"
        className={`locked-card ${compact ? 'mini' : ''}`}
        onClick={buyNextSlot}
      >
        <Lock size={compact ? 17 : 20} color="#5c4332" />
        <div style={{ fontWeight: 800, fontSize: compact ? '0.76rem' : '0.84rem', color: 'var(--ink)' }}>
          #{unlockedSlots + 1}
        </div>
        <div
          style={{
            fontSize: '0.74rem',
            fontWeight: 800,
            color: 'var(--ink-soft)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
          }}
        >
          <Coins size={12} /> {formatCompactId(getNextSlotCost(unlockedSlots))}
        </div>
      </button>
    ) : null;

  // Build tiered wood shelves for 'shelf' layout
  const perTier = isMobile ? 2 : 4;
  const shelfItems: (Jar | 'locked')[] = [
    ...jars,
    ...(unlockedSlots < MAX_SLOTS ? (['locked'] as const) : []),
  ];
  const tiers: (Jar | 'locked')[][] = [];
  for (let i = 0; i < shelfItems.length; i += perTier) {
    tiers.push(shelfItems.slice(i, i + perTier));
  }

  const scrollCarousel = (dir: number) => {
    if (carouselRef.current) {
      carouselRef.current.scrollBy({ left: dir * 240, behavior: 'smooth' });
    }
  };

  const focusedJar = jars[focusJarIdx] ?? jars[0];

  const handleFinishTutorial = () => {
    if (!tutorialCompleted) {
      completeTutorial();
      if (session?.mode === 'supabase') {
        saveCloudSave(session.id, getSerializableState());
      }
    }
    setManualTutorial(false);
  };

  if (!authChecked) {
    return (
      <div className="welcome-shell">
        <div className="welcome-splash">
          <img src="/assets/mascot_betta.png" alt="Juragan Cupang" className="welcome-mascot" />
          <div className="welcome-splash-title">Membuka Toko Juragan...</div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <>
        <WelcomeScreen />
        {toast && <div className={`toast ${toast.type}`}>{toast.text}</div>}
      </>
    );
  }

  return (
    <div className={`app-shell theme-${rackTheme}`}>
      <HudBar onOpenModal={setActiveModal} />

      {globalEvent.eventActive && (globalEvent.eventBanner || globalEvent.eventIncomeMult > 1) && (
        <div className="event-banner">
          <Megaphone size={15} color="#5b21b6" />
          <span>
            <b>EVENT:</b> {globalEvent.eventBanner || 'Event Spesial sedang berlangsung!'}
            {globalEvent.eventIncomeMult > 1 && ` • Bonus ${globalEvent.eventIncomeMult}x Koin`}
          </span>
        </div>
      )}

      {travelingCollector && (
        <div className="collector-banner">
          <div className="offline-text">
            <Sparkles size={15} color="#065f46" />
            <span>
              <b>{travelingCollector.name}</b> mampir!{' '}
              {travelingCollector.kind === 'offer_egg' ? (
                <>
                  Tawarkan <b>Telur {RARITY_LABELS[travelingCollector.guaranteedRarity!]}</b> spesial seharga{' '}
                  <b>{formatCompactId(travelingCollector.costCoins ?? 0)} Koin</b> (
                  {Math.max(1, Math.ceil((travelingCollector.expiresAt - now) / 1000))}s).
                </>
              ) : (
                <>
                  Mau beli <b>{travelingCollector.fishName}</b> seharga{' '}
                  <b>{formatCompactId(travelingCollector.offerCoins ?? 0)} Koin</b> &{' '}
                  <b>+{formatCompactId(travelingCollector.offerPearls ?? 0)} Mutiara</b> (
                  {Math.max(1, Math.ceil((travelingCollector.expiresAt - now) / 1000))}s)!
                </>
              )}
            </span>
          </div>
          <div className="offline-actions">
            <button className="btn compact emerald" onClick={acceptCollectorOffer}>
              {travelingCollector.kind === 'offer_egg' ? 'Beli Telur' : 'Jual Sekarang'}
            </button>
            <button className="btn-ico sm" aria-label="Tutup" onClick={dismissCollector}>
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {offlineSummary && (
        <div className="offline-banner">
          <div className="offline-text">
            <Sparkles size={15} color="#b45309" />
            <span>
              Selamat datang kembali! Selama <b>{formatAwayDuration(offlineSummary.awaySec)}</b> offline, toplesmu mengumpulkan{' '}
              <b>+{formatCompactId(offlineSummary.coinsAdded)}</b> koin di gelembung.
            </span>
          </div>
          <div className="offline-actions">
            <button
              className="btn compact amber"
              onClick={() => {
                harvestAll();
                dismissOfflineSummary();
              }}
            >
              <Coins size={13} /> Panen Semua
            </button>
            <button className="btn-ico sm" aria-label="Tutup" onClick={dismissOfflineSummary}>
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* HUD 1: Status Toples (Sticky di atas rak — selalu terlihat meski punya banyak toples!) */}
      <JarDrawer onOpenFishShop={() => setActiveModal('fishShop')} />

      <main className="rack-section">
        {layout === 'shelf' && (
          <div className="etalase-cabinet">
            {tiers.map((tier, tIdx) => (
              <div className="shelf-tier" key={`tier-${tIdx}`}>
                <div className="shelf-tier-row">
                  {tier.map((entry) =>
                    entry === 'locked'
                      ? renderLockedCard(false)
                      : renderJarCard(entry, isMobile ? 175 : 195, true)
                  )}
                </div>
                <div className="shelf-plank" />
              </div>
            ))}
          </div>
        )}

        {layout === 'carousel' && (
          <div className="carousel-wrap">
            <button
              className="carousel-arrow left"
              aria-label="Geser kiri"
              onClick={() => scrollCarousel(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <div className="carousel-track" ref={carouselRef}>
              {jars.map((jar) => (
                <div className="carousel-item" key={jar.id}>
                  {renderJarCard(jar, 200, false)}
                </div>
              ))}
              {unlockedSlots < MAX_SLOTS && (
                <div className="carousel-item">{renderLockedCard(false)}</div>
              )}
            </div>
            <button
              className="carousel-arrow right"
              aria-label="Geser kanan"
              onClick={() => scrollCarousel(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {layout === 'compact' && (
          <div className="compact-grid">
            {jars.map((jar) => renderJarCard(jar, 148, false))}
            {renderLockedCard(true)}
          </div>
        )}

        {layout === 'dropdown' && focusedJar && (
          <div className="dropdown-rack">
            <div className="dropdown-rack-bar">
              <button
                className="btn-ico sm"
                disabled={focusJarIdx <= 0}
                onClick={() => {
                  const next = Math.max(0, focusJarIdx - 1);
                  setFocusJarIdx(next);
                  selectJar(jars[next].id);
                }}
              >
                <ChevronLeft size={15} />
              </button>
              <select
                className="select-input"
                style={{ maxWidth: 320 }}
                value={focusJarIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setFocusJarIdx(idx);
                  selectJar(jars[idx].id);
                }}
              >
                {jars.map((j, idx) => {
                  const jNeedsCare =
                    j.fish &&
                    !j.fish.isEggPending &&
                    !(j.fish.hatchesAt && j.fish.hatchesAt > now) &&
                    (j.water < 35 || j.hunger < 25);
                  return (
                    <option key={j.id} value={idx}>
                      Toples #{j.slotIndex + 1} —{' '}
                      {j.fish
                        ? `${j.fish.name} (${RARITY_LABELS[j.fish.rarity]})${jNeedsCare ? ' • Perlu rawat' : ''}`
                        : 'Kosong'}
                    </option>
                  );
                })}
              </select>
              <button
                className="btn-ico sm"
                disabled={focusJarIdx >= jars.length - 1}
                onClick={() => {
                  const next = Math.min(jars.length - 1, focusJarIdx + 1);
                  setFocusJarIdx(next);
                  selectJar(jars[next].id);
                }}
              >
                <ChevronRight size={15} />
              </button>
              {unlockedSlots < MAX_SLOTS && (
                <button className="btn compact amber" onClick={buyNextSlot}>
                  <Lock size={12} /> #{unlockedSlots + 1} (<Coins size={11} />{' '}
                  {formatCompactId(getNextSlotCost(unlockedSlots))})
                </button>
              )}
            </div>
            <div className="dropdown-stage">{renderJarCard(focusedJar, 240, false)}</div>
          </div>
        )}
      </main>

      {/* HUD 2: Tas Penyimpanan (Fixed dock di bawah — posisi tidak berubah saat di-minimize!) */}
      <TasHud
        equippedTool={equippedTool}
        onSelectTool={setEquippedTool}
        onDragToolChange={setDraggedTool}
        onOpenEquipShop={() => setActiveModal('equipShop')}
      />

      {activeModal === 'fishShop' && <FishShopModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'equipShop' && <EquipShopModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'breed' && <BreedingModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'market' && <MarketModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'settings' && (
        <SettingsModal
          layout={layout}
          onChangeLayout={handleChangeLayout}
          onOpenTutorial={() => setManualTutorial(true)}
          onClose={() => setActiveModal(null)}
        />
      )}
      {activeModal === 'auth' && (
        <AuthModal
          onClose={() => setActiveModal(null)}
          onOpenAdmin={() => setActiveModal('admin')}
        />
      )}
      {activeModal === 'admin' && <AdminModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'missions' && <MissionsModal onClose={() => setActiveModal(null)} />}
      {activeModal === 'arena' && <ArenaModal onClose={() => setActiveModal(null)} />}

      {(!tutorialCompleted || manualTutorial) && (
        <TutorialModal username={session.username} onFinish={handleFinishTutorial} />
      )}

      {toast && <div className={`toast ${toast.type}`}>{toast.text}</div>}
    </div>
  );
}

export default App;
