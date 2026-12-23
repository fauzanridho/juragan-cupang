import { create } from 'zustand';
import {
  playBubblePop,
  playCoinHarvest,
  playFeedPlop,
  playUpgradeChime,
  playWaterSplash,
} from '../engine/audio';
import {
  triggerJarPellets,
  triggerJarRipple,
  triggerJarSparkles,
} from '../engine/bettaRenderer';
import {
  CARE_COSTS,
  EGG_HATCH_MS,
  FLARE_DURATION_MS,
  getBreedCost,
  getNextSlotCost,
  getRerollCost,
  JENTIK_BOOST_MS,
  KETAPANG_DURATION_MS,
  MARKET_TAX_RATE,
  MAX_BREED_COUNT,
  MAX_SLOTS,
  SHOP_RESTOCK_MS,
  UPGRADE_COSTS,
  WEATHER_CATALOG,
  WEATHER_DURATION_MS,
} from '../data/catalog';
import {
  getFishIncomePerSec,
  getFishSellValue,
  getJarBubbleCap,
  getMarketPriceBand,
} from '../engine/economy';
import { breedFish, createFish, getCollectionKey, uid } from '../engine/genetics';
import { DEFAULT_GLOBAL_EVENT } from '../services/cloudService';
import { loadLocalSave, saveLocalSave } from '../services/storageAdapter';
import {
  ActiveWeather,
  Fish,
  GameStateData,
  Inventory,
  Jar,
  MarketListing,
  ShopStockItem,
  GlobalEventConfig,
  TankUpgrades,
  UserSession,
  WeatherType,
} from '../types/game';

interface ToastMessage {
  id: string;
  text: string;
  type: 'info' | 'success' | 'warn';
}

export interface OfflineSummary {
  awaySec: number;
  coinsAdded: number;
}

interface GameStore extends GameStateData {
  selectedJarId: string | null;
  toast: ToastMessage | null;
  offlineSummary: OfflineSummary | null;
  session: UserSession | null;
  globalEvent: GlobalEventConfig;
  setSession: (session: UserSession | null) => void;
  applyGlobalEvent: (cfg: GlobalEventConfig) => void;
  buyEventShopItem: (itemId: string) => boolean;
  getSerializableState: () => GameStateData;
  hydrateFromCloud: (saved: GameStateData) => void;
  completeTutorial: () => void;
  initNewPlayerState: () => void;
  selectJar: (jarId: string | null) => void;
  showToast: (text: string, type?: 'info' | 'success' | 'warn') => void;
  clearToast: () => void;
  dismissOfflineSummary: () => void;
  setWeather: (type: WeatherType, durationMs?: number, startedBy?: 'auto' | 'admin') => void;
  renameFish: (jarId: string, newName: string) => boolean;
  tickAll: () => void;
  harvestJar: (jarId: string) => number;
  harvestAll: () => number;
  buyConsumable: (item: 'pellet' | 'jentik' | 'ketapang', qty?: number) => boolean;
  installJarEquip: (jarId: string, kind: 'filter' | 'ledLight') => boolean;
  removeJarEquip: (jarId: string, kind: 'filter' | 'ledLight') => boolean;
  feedJar: (jarId: string, kind: 'pellet' | 'jentik') => boolean;
  changeWater: (jarId: string) => boolean;
  addKetapang: (jarId: string) => boolean;
  triggerFlare: (jarId: string) => boolean;
  sellFish: (jarId: string) => boolean;
  sellStoredFish: (fishId: string) => boolean;
  storeFish: (jarId: string) => boolean;
  placeFishFromStorage: (fishId: string, targetJarId?: string) => boolean;
  buyUpgrade: (upgrade: keyof TankUpgrades) => boolean;
  buyNextSlot: () => boolean;
  buyShopItem: (itemId: string) => boolean;
  rerollShop: () => boolean;
  breedPair: (refA: string, refB: string) => boolean;
  listFishOnMarket: (jarId: string, pricePearls: number) => boolean;
  buyMarketListing: (listingId: string) => boolean;
  cancelMarketListing: (listingId: string) => boolean;
  resetGame: () => void;
}

const DEFAULT_INVENTORY: Inventory = {
  pellet: 3,
  jentik: 1,
  ketapang: 1,
  filter: 0,
  ledLight: 0,
};

const NPC_SELLERS = ['RakaBetta', 'NadiaFish', 'AquaticBms', 'SuryaHalfmoon', 'KoiGaleri'];
let lastAutoSaveAt = Date.now();

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = String(totalSec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function rollNextWeather(prev: WeatherType): WeatherType {
  const r = Math.random();
  let next: WeatherType = 'sunny';
  if (r < 0.42) next = 'sunny';
  else if (r < 0.65) next = 'rain';
  else if (r < 0.84) next = 'full_moon';
  else next = 'golden_hour';
  if (next === prev && prev !== 'sunny') return 'sunny';
  return next;
}

function generateShopStock(): ShopStockItem[] {
  const f1 = createFish({ stage: 'juvenile' });
  const f2 = createFish({ stage: 'juvenile' });
  const f3 = createFish({ rarity: Math.random() < 0.35 ? 'rare' : 'uncommon', stage: 'adult' });

  const costMap: Record<Fish['rarity'], number> = {
    common: 180,
    uncommon: 480,
    rare: 1450,
    epic: 4500,
    mythic: 15000,
  };

  return [
    {
      id: uid('shop'),
      kind: 'egg',
      label: 'Telur Cupang Acak',
      costCoins: CARE_COSTS.eggRegular,
      sold: false,
    },
    {
      id: uid('shop'),
      kind: 'fish',
      label: `${f1.name} (${f1.rarity})`,
      costCoins: costMap[f1.rarity],
      fishPreview: {
        name: f1.name,
        rarity: f1.rarity,
        tail: f1.tail,
        pattern: f1.pattern,
        mutation: f1.mutation,
        primaryColor: f1.primaryColor,
        accentColor: f1.accentColor,
        stage: f1.stage,
        growthProgress: f1.growthProgress,
        generation: f1.generation,
      },
      sold: false,
    },
    {
      id: uid('shop'),
      kind: 'fish',
      label: `${f2.name} (${f2.rarity})`,
      costCoins: costMap[f2.rarity],
      fishPreview: {
        name: f2.name,
        rarity: f2.rarity,
        tail: f2.tail,
        pattern: f2.pattern,
        mutation: f2.mutation,
        primaryColor: f2.primaryColor,
        accentColor: f2.accentColor,
        stage: f2.stage,
        growthProgress: f2.growthProgress,
        generation: f2.generation,
      },
      sold: false,
    },
    {
      id: uid('shop'),
      kind: 'fish',
      label: `${f3.name} (${f3.rarity})`,
      costCoins: Math.round(costMap[f3.rarity] * 1.35),
      fishPreview: {
        name: f3.name,
        rarity: f3.rarity,
        tail: f3.tail,
        pattern: f3.pattern,
        mutation: f3.mutation,
        primaryColor: f3.primaryColor,
        accentColor: f3.accentColor,
        stage: f3.stage,
        growthProgress: f3.growthProgress,
        generation: f3.generation,
      },
      sold: false,
    },
  ];
}

function createNpcListing(rarity?: Fish['rarity']): MarketListing {
  const pool: Fish['rarity'][] = ['uncommon', 'rare', 'epic'];
  const picked = rarity ?? pool[Math.floor(Math.random() * pool.length)];
  const f = createFish({ rarity: picked, stage: 'adult' });
  const band = getMarketPriceBand(f);
  return {
    id: uid('mkt'),
    sellerName: NPC_SELLERS[Math.floor(Math.random() * NPC_SELLERS.length)],
    fish: f,
    pricePearls: band.fair,
    status: 'active',
    createdAt: Date.now(),
  };
}

function generateInitialMarketListings(): MarketListing[] {
  const presets: Fish['rarity'][] = ['uncommon', 'rare', 'epic'];
  return presets.map((rarity, idx) => ({
    ...createNpcListing(rarity),
    sellerName: NPC_SELLERS[idx % NPC_SELLERS.length],
    createdAt: Date.now() - idx * 3600 * 1000,
  }));
}

function createInitialData(): GameStateData {
  const now = Date.now();
  const starterFish = createFish({
    rarity: 'common',
    stage: 'adult',
    name: 'Bintang',
  });
  return {
    coins: 50,
    pearls: 5,
    unlockedSlots: 2,
    rerollCountThisHour: 0,
    rerollResetAt: now + 3600 * 1000,
    shopRestockAt: now + SHOP_RESTOCK_MS,
    shopStock: generateShopStock(),
    tankUpgrades: { mirror: false, filter: false, ledLight: false },
    inventory: { ...DEFAULT_INVENTORY },
    storedFish: [],
    jars: [
      {
        id: 'jar-0',
        slotIndex: 0,
        fish: starterFish,
        water: 95,
        hunger: 90,
        ketapangUntil: 0,
        flareUntil: 0,
        growthBoostUntil: 0,
        bubbleBank: 8,
        lastTickAt: now,
      },
      {
        id: 'jar-1',
        slotIndex: 1,
        fish: null,
        water: 100,
        hunger: 100,
        ketapangUntil: 0,
        flareUntil: 0,
        growthBoostUntil: 0,
        bubbleBank: 0,
        lastTickAt: now,
      },
    ],
    collectionLog: [getCollectionKey(starterFish)],
    museum: [],
    marketListings: generateInitialMarketListings(),
    activeWeather: {
      type: 'sunny',
      endsAt: now + WEATHER_DURATION_MS,
      startedBy: 'auto',
    },
    tutorialCompleted: false,
    lastSavedAt: now,
  };
}

function hydrateInitialState(): { data: GameStateData; offlineSummary: OfflineSummary | null } {
  const saved = loadLocalSave();
  if (!saved) return { data: createInitialData(), offlineSummary: null };
  const now = Date.now();
  const elapsedSec = Math.min(8 * 3600, Math.max(0, (now - saved.lastSavedAt) / 1000));
  const collectionCount = (saved.collectionLog ?? []).length;

  const migratedFromMuseum: Fish[] = (saved.museum ?? []).map((m) => ({
    id: uid('fish'),
    name: m.fishName,
    rarity: m.rarity,
    tail: m.tail,
    pattern: m.pattern,
    mutation: m.mutation,
    primaryColor: m.primaryColor,
    accentColor: m.accentColor,
    stage: 'adult',
    growthProgress: 100,
    generation: 1,
    breedCount: 0,
    inMuseum: false,
    isListed: false,
    createdAt: m.donatedAt || now,
  }));

  const storedFish: Fish[] = [...(saved.storedFish ?? []), ...migratedFromMuseum];
  let totalOfflineAdded = 0;

  const jars = saved.jars.map((jar) => {
    if (!jar.fish) return { ...jar, lastTickAt: now };
    const rate = getFishIncomePerSec(jar, jar.fish, saved.tankUpgrades, collectionCount, now, 'sunny');
    const cap = getJarBubbleCap(jar, jar.fish, saved.tankUpgrades, collectionCount, now, 'sunny');
    const nextBank = Math.min(cap, jar.bubbleBank + rate * elapsedSec * 0.5);
    totalOfflineAdded += Math.max(0, nextBank - jar.bubbleBank);
    return {
      ...jar,
      bubbleBank: nextBank,
      lastTickAt: now,
    };
  });

  const mergedInv: Inventory = {
    pellet: saved.inventory?.pellet ?? DEFAULT_INVENTORY.pellet,
    jentik: saved.inventory?.jentik ?? DEFAULT_INVENTORY.jentik,
    ketapang: saved.inventory?.ketapang ?? DEFAULT_INVENTORY.ketapang,
    filter: saved.inventory?.filter ?? 0,
    ledLight: saved.inventory?.ledLight ?? 0,
  };

  const nextUpgrades = { ...saved.tankUpgrades };
  if (nextUpgrades.filter) {
    mergedInv.filter += 1;
    nextUpgrades.filter = false;
  }
  if (nextUpgrades.ledLight) {
    mergedInv.ledLight += 1;
    nextUpgrades.ledLight = false;
  }

  const activeWeather: ActiveWeather =
    saved.activeWeather && saved.activeWeather.endsAt > now
      ? saved.activeWeather
      : { type: 'sunny', endsAt: now + WEATHER_DURATION_MS, startedBy: 'auto' };

  const offlineSummary =
    elapsedSec >= 60 && Math.floor(totalOfflineAdded) >= 5
      ? { awaySec: Math.floor(elapsedSec), coinsAdded: Math.floor(totalOfflineAdded) }
      : null;

  return {
    data: {
      ...saved,
      tankUpgrades: nextUpgrades,
      inventory: mergedInv,
      storedFish,
      museum: [],
      jars,
      activeWeather,
      tutorialCompleted:
        saved.tutorialCompleted === true ||
        saved.unlockedSlots > 2 ||
        storedFish.length > 0 ||
        (saved.collectionLog?.length ?? 0) > 1 ||
        saved.coins !== 50,
      lastSavedAt: now,
    },
    offlineSummary,
  };
}

function extractData(state: GameStore): GameStateData {
  return {
    coins: state.coins,
    pearls: state.pearls,
    unlockedSlots: state.unlockedSlots,
    rerollCountThisHour: state.rerollCountThisHour,
    rerollResetAt: state.rerollResetAt,
    shopRestockAt: state.shopRestockAt,
    shopStock: state.shopStock,
    tankUpgrades: state.tankUpgrades,
    inventory: state.inventory,
    storedFish: state.storedFish,
    jars: state.jars,
    collectionLog: state.collectionLog,
    museum: state.museum,
    marketListings: state.marketListings,
    activeWeather: state.activeWeather,
    tutorialCompleted: state.tutorialCompleted ?? false,
    lastSavedAt: Date.now(),
  };
}

function persist(state: GameStore) {
  saveLocalSave(extractData(state));
}

const initial = hydrateInitialState();

export const useGameStore = create<GameStore>((set, get) => ({
  ...initial.data,
  selectedJarId: null,
  toast: null,
  offlineSummary: initial.offlineSummary,
  session: null,
  globalEvent: DEFAULT_GLOBAL_EVENT,

  setSession: (session) => set({ session }),

  applyGlobalEvent: (cfg) => {
    const now = Date.now();
    const shouldOverrideWeather = cfg.weatherStartedBy === 'admin' && cfg.weatherEndsAt > now;
    set((s) => ({
      globalEvent: cfg,
      activeWeather: shouldOverrideWeather
        ? { type: cfg.weatherType, endsAt: cfg.weatherEndsAt, startedBy: 'admin' }
        : s.activeWeather,
    }));
  },

  getSerializableState: () => extractData(get()),

  hydrateFromCloud: (saved) => {
    const now = Date.now();
    // Jika save lama sudah punya progres bermain, anggap tutorial sudah selesai
    const hasPlayedBefore =
      saved.tutorialCompleted === true ||
      saved.unlockedSlots > 2 ||
      (saved.storedFish?.length ?? 0) > 0 ||
      (saved.collectionLog?.length ?? 0) > 1 ||
      saved.coins !== 50;
    const nextData: GameStateData = {
      ...saved,
      tutorialCompleted: hasPlayedBefore,
      lastSavedAt: now,
      jars: saved.jars.map((j) => ({ ...j, lastTickAt: now })),
    };
    set({
      ...nextData,
      offlineSummary: null,
    });
    saveLocalSave(nextData);
  },

  completeTutorial: () => {
    set({ tutorialCompleted: true });
    persist(get());
  },

  initNewPlayerState: () => {
    const fresh = createInitialData();
    set({ ...fresh, selectedJarId: null, offlineSummary: null });
    saveLocalSave(fresh);
  },

  buyEventShopItem: (itemId) => {
    const state = get();
    const item = state.globalEvent.eventShopItems.find((e) => e.id === itemId && e.active);
    if (!item) return false;
    if (state.coins < item.costCoins) {
      get().showToast('Koin tidak cukup untuk Telur Event ini.', 'warn');
      return false;
    }

    const emptyJar = state.jars.find((j) => !j.fish);
    const weatherBonus = WEATHER_CATALOG[state.activeWeather.type].mutationBonus;
    let newFish = createFish({
      rarity: item.guaranteedRarity,
      isEgg: Boolean(emptyJar),
      isEggPending: !emptyJar,
      mutationBonus: weatherBonus + 10,
    });
    if (item.forcedMutation) {
      newFish = { ...newFish, mutation: item.forcedMutation };
    }

    const key = getCollectionKey(newFish);
    const nextLog = state.collectionLog.includes(key)
      ? state.collectionLog
      : [...state.collectionLog, key];

    playUpgradeChime();
    if (emptyJar) {
      set({
        coins: state.coins - item.costCoins,
        collectionLog: nextLog,
        jars: state.jars.map((j) =>
          j.id === emptyJar.id
            ? { ...j, fish: newFish, water: 100, hunger: 100, bubbleBank: 0 }
            : j
        ),
      });
      get().showToast(
        `${item.label} masuk Toples #${emptyJar.slotIndex + 1}! Menetas dalam 30 detik.`,
        'success'
      );
    } else {
      set({
        coins: state.coins - item.costCoins,
        collectionLog: nextLog,
        storedFish: [newFish, ...state.storedFish],
      });
      get().showToast(
        `Toples penuh — ${item.label} disimpan ke Tas.`,
        'success'
      );
    }
    persist(get());
    return true;
  },

  selectJar: (jarId) => set({ selectedJarId: jarId }),

  showToast: (text, type = 'info') => {
    const id = uid('toast');
    set({ toast: { id, text, type } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 3400);
  },

  clearToast: () => set({ toast: null }),

  dismissOfflineSummary: () => set({ offlineSummary: null }),

  setWeather: (type, durationMs = WEATHER_DURATION_MS, startedBy = 'admin') => {
    const next: ActiveWeather = {
      type,
      endsAt: Date.now() + durationMs,
      startedBy,
    };
    set({ activeWeather: next });
    const meta = WEATHER_CATALOG[type];
    get().showToast(`Cuaca berubah: ${meta.label} (${meta.shortEffect})`, 'info');
    persist(get());
  },

  renameFish: (jarId, newName) => {
    const trimmed = newName.trim().slice(0, 18);
    if (!trimmed) return false;
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.fish) return false;
    set({
      jars: state.jars.map((j) =>
        j.id === jarId && j.fish ? { ...j, fish: { ...j.fish, name: trimmed } } : j
      ),
    });
    get().showToast(`Nama ikan diganti jadi "${trimmed}".`, 'success');
    persist(get());
    return true;
  },

  tickAll: () => {
    const now = Date.now();
    const state = get();
    let hatchedMsg: string | null = null;
    let grownMsg: string | null = null;
    let marketSoldMsg: string | null = null;
    let weatherMsg: string | null = null;

    // 1. Weather cycle rotation
    let nextWeather = state.activeWeather;
    if (now >= state.activeWeather.endsAt) {
      const nextType = rollNextWeather(state.activeWeather.type);
      nextWeather = {
        type: nextType,
        endsAt: now + WEATHER_DURATION_MS,
        startedBy: 'auto',
      };
      const meta = WEATHER_CATALOG[nextType];
      if (nextType !== 'sunny') {
        weatherMsg = `Cuaca berubah: ${meta.label} (${meta.shortEffect})!`;
      }
    }

    const weatherMeta = WEATHER_CATALOG[nextWeather.type];
    const collectionCount = state.collectionLog.length;

    // 2. Tick jars
    let updatedJars = state.jars.map((jar) => {
      const deltaSec = Math.min(5, Math.max(0.1, (now - jar.lastTickAt) / 1000));
      if (!jar.fish) return { ...jar, lastTickAt: now };

      let fish = jar.fish;
      if (fish.hatchesAt && now >= fish.hatchesAt) {
        fish = { ...fish, hatchesAt: undefined, isEggPending: false };
        hatchedMsg = `${fish.name} (${fish.rarity.toUpperCase()}) baru saja menetas!`;
      }

      const isEgg = Boolean(fish.isEggPending || (fish.hatchesAt && fish.hatchesAt > now));
      let nextBank = jar.bubbleBank;
      let nextWater = jar.water;
      let nextHunger = jar.hunger;

      if (!isEgg && !fish.isListed && !fish.inMuseum) {
        const eventMult = state.globalEvent.eventActive ? state.globalEvent.eventIncomeMult : 1;
        const rate = getFishIncomePerSec(
          jar,
          fish,
          state.tankUpgrades,
          collectionCount,
          now,
          nextWeather.type,
          eventMult
        );
        const cap = getJarBubbleCap(
          jar,
          fish,
          state.tankUpgrades,
          collectionCount,
          now,
          nextWeather.type,
          eventMult
        );
        nextBank = Math.min(cap, jar.bubbleBank + rate * deltaSec);

        const filterFactor = jar.hasFilter ? 0.4 : 1.0;
        const weatherWaterFactor = weatherMeta.waterDecayMult;
        nextWater = Math.max(5, jar.water - 0.14 * filterFactor * weatherWaterFactor * deltaSec);
        nextHunger = Math.max(5, jar.hunger - 0.18 * deltaSec);

        if (fish.stage !== 'adult') {
          const boost = now < jar.growthBoostUntil ? 2.2 : 1.0;
          const nextGrowth = Math.min(100, fish.growthProgress + 0.65 * boost * deltaSec);
          let nextStage: Fish['stage'] = fish.stage;
          if (nextGrowth >= 100) {
            nextStage = 'adult';
            grownMsg = `${fish.name} tumbuh jadi Dewasa!`;
          } else if (nextGrowth >= 50) {
            nextStage = 'juvenile';
          }
          fish = { ...fish, growthProgress: nextGrowth, stage: nextStage };
        }
      }

      return {
        ...jar,
        fish,
        water: nextWater,
        hunger: nextHunger,
        bubbleBank: nextBank,
        lastTickAt: now,
      };
    });

    // 3. NPC buyer simulation for player's own active Market listings
    let nextPearls = state.pearls;
    let nextListings = state.marketListings;
    let marketChanged = false;

    const ownActive = nextListings.filter((m) => m.isOwnListing && m.status === 'active');
    if (ownActive.length > 0) {
      for (const listing of ownActive) {
        const ageSec = (now - listing.createdAt) / 1000;
        if (ageSec < 6) continue; // tunggu minimal 6 detik setelah dipasang
        const band = getMarketPriceBand(listing.fish);
        const ratio = listing.pricePearls / Math.max(1, band.fair);
        // Semakin wajar/murah harganya, semakin cepat NPC membeli
        const buyChancePerTick = ratio <= 1.05 ? 0.035 : ratio <= 1.5 ? 0.018 : 0.008;
        if (Math.random() < buyChancePerTick) {
          const tax = Math.floor(listing.pricePearls * MARKET_TAX_RATE);
          const net = Math.max(1, listing.pricePearls - tax);
          nextPearls += net;
          marketChanged = true;
          nextListings = nextListings.map((m) =>
            m.id === listing.id ? { ...m, status: 'sold' } : m
          );
          updatedJars = updatedJars.map((j) =>
            j.fish?.id === listing.fish.id
              ? { ...j, fish: null, bubbleBank: 0, ketapangUntil: 0, flareUntil: 0 }
              : j
          );
          marketSoldMsg = `${listing.fish.name} laku di Pasar! +${net} Mutiara (pajak ${tax} hangus).`;
          break; // maks 1 penjualan per tick
        }
      }
    }

    // Jaga agar selalu ada minimal 2 listing NPC aktif di Pasar
    const npcActiveCount = nextListings.filter((m) => !m.isOwnListing && m.status === 'active').length;
    if (npcActiveCount < 2) {
      nextListings = [...nextListings, createNpcListing()];
      marketChanged = true;
    }

    // 4. Shop restock & reroll reset
    let nextShopStock = state.shopStock;
    let nextRestockAt = state.shopRestockAt;
    if (now >= state.shopRestockAt) {
      nextShopStock = generateShopStock();
      nextRestockAt = now + SHOP_RESTOCK_MS;
    }

    let nextRerollCount = state.rerollCountThisHour;
    let nextRerollReset = state.rerollResetAt;
    if (now >= state.rerollResetAt) {
      nextRerollCount = 0;
      nextRerollReset = now + 3600 * 1000;
    }

    set({
      jars: updatedJars,
      pearls: nextPearls,
      marketListings: nextListings,
      shopStock: nextShopStock,
      shopRestockAt: nextRestockAt,
      rerollCountThisHour: nextRerollCount,
      rerollResetAt: nextRerollReset,
      activeWeather: nextWeather,
    });

    if (marketSoldMsg) {
      playCoinHarvest();
      get().showToast(marketSoldMsg, 'success');
      persist(get());
      lastAutoSaveAt = now;
    } else if (hatchedMsg) {
      playUpgradeChime();
      get().showToast(hatchedMsg, 'success');
      persist(get());
      lastAutoSaveAt = now;
    } else if (grownMsg) {
      get().showToast(grownMsg, 'info');
    } else if (weatherMsg) {
      get().showToast(weatherMsg, 'info');
    }

    // 5. Auto-save berkala tiap 10 detik saat idle agar progres tumbuh & koin tidak hilang saat refresh
    if (marketChanged || now - lastAutoSaveAt >= 10_000) {
      persist(get());
      lastAutoSaveAt = now;
    }
  },

  harvestJar: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar) return 0;
    const amount = Math.floor(jar.bubbleBank);
    if (amount <= 0) return 0;

    playBubblePop();
    playCoinHarvest();
    triggerJarSparkles(jarId, 9);
    set({
      coins: state.coins + amount,
      jars: state.jars.map((j) =>
        j.id === jarId ? { ...j, bubbleBank: j.bubbleBank - amount } : j
      ),
    });
    persist(get());
    return amount;
  },

  harvestAll: () => {
    const state = get();
    let total = 0;
    const updated = state.jars.map((j) => {
      const amt = Math.floor(j.bubbleBank);
      if (amt > 0) triggerJarSparkles(j.id, 7);
      total += amt;
      return { ...j, bubbleBank: j.bubbleBank - amt };
    });
    if (total <= 0) return 0;
    playCoinHarvest();
    set({ coins: state.coins + total, jars: updated, offlineSummary: null });
    get().showToast(`Panen +${total.toLocaleString('id-ID')} Koin dari sarang busa!`, 'success');
    persist(get());
    return total;
  },

  buyConsumable: (item, qty = 1) => {
    const state = get();
    const unitCost = CARE_COSTS[item];
    const totalCost = unitCost * qty;
    if (state.coins < totalCost) {
      get().showToast('Koin tidak cukup untuk membeli item ini.', 'warn');
      return false;
    }
    playUpgradeChime();
    const labels: Record<'pellet' | 'jentik' | 'ketapang', string> = {
      pellet: 'Pelet',
      jentik: 'Jentik Nyamuk',
      ketapang: 'Daun Ketapang',
    };
    set({
      coins: state.coins - totalCost,
      inventory: {
        ...state.inventory,
        [item]: state.inventory[item] + qty,
      },
    });
    get().showToast(`+${qty} ${labels[item]} masuk ke Tas!`, 'success');
    persist(get());
    return true;
  },

  feedJar: (jarId, kind) => {
    const state = get();
    if (state.inventory[kind] <= 0) {
      get().showToast(
        kind === 'pellet'
          ? 'Stok Pelet di Tas habis! Beli dulu di Toko Alat.'
          : 'Stok Jentik di Tas habis! Beli dulu di Toko Alat.',
        'warn'
      );
      return false;
    }
    const now = Date.now();
    set({
      inventory: {
        ...state.inventory,
        [kind]: state.inventory[kind] - 1,
      },
      jars: state.jars.map((j) =>
        j.id === jarId
          ? {
              ...j,
              hunger: Math.min(100, j.hunger + (kind === 'pellet' ? 40 : 70)),
              growthBoostUntil: kind === 'jentik' ? now + JENTIK_BOOST_MS : j.growthBoostUntil,
            }
          : j
      ),
    });
    playFeedPlop();
    triggerJarPellets(jarId, kind === 'pellet' ? 6 : 8);
    get().showToast(
      kind === 'pellet' ? 'Pelet diberikan!' : 'Jentik diberikan! Tumbuh 2x lebih cepat.',
      'success'
    );
    persist(get());
    return true;
  },

  changeWater: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (jar && jar.water >= 98) {
      get().showToast('Air toples masih bersih.', 'info');
      return false;
    }
    if (state.coins < CARE_COSTS.waterChange) {
      get().showToast('Koin tidak cukup untuk ganti air.', 'warn');
      return false;
    }
    playWaterSplash();
    triggerJarRipple(jarId);
    set({
      coins: state.coins - CARE_COSTS.waterChange,
      jars: state.jars.map((j) => (j.id === jarId ? { ...j, water: 100 } : j)),
    });
    get().showToast('Air toples kembali jernih!', 'success');
    persist(get());
    return true;
  },

  addKetapang: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar) return false;
    const now = Date.now();
    if (now < jar.ketapangUntil) {
      get().showToast(
        `Daun Ketapang masih aktif (${formatCountdown(jar.ketapangUntil - now)}) — efek tidak ditumpuk.`,
        'warn'
      );
      return false;
    }
    if (state.inventory.ketapang <= 0) {
      get().showToast('Stok Daun Ketapang di Tas habis! Beli dulu di Toko Alat.', 'warn');
      return false;
    }
    playWaterSplash();
    triggerJarRipple(jarId);
    set({
      inventory: {
        ...state.inventory,
        ketapang: state.inventory.ketapang - 1,
      },
      jars: state.jars.map((j) =>
        j.id === jarId
          ? {
              ...j,
              ketapangUntil: now + KETAPANG_DURATION_MS,
              water: Math.min(100, j.water + 15),
            }
          : j
      ),
    });
    get().showToast('Daun Ketapang dipasang! Koin/dtk 1.5x selama 5 menit.', 'success');
    persist(get());
    return true;
  },

  triggerFlare: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar) return false;
    if (!state.tankUpgrades.mirror) {
      get().showToast('Beli Cermin Mini di Toko Alat dulu untuk latihan flaring.', 'warn');
      return false;
    }
    const now = Date.now();
    if (now < jar.flareUntil) {
      get().showToast(
        `Flaring masih aktif (${formatCountdown(jar.flareUntil - now)}) — efek tidak ditumpuk.`,
        'warn'
      );
      return false;
    }
    playBubblePop();
    triggerJarRipple(jarId);
    set({
      jars: state.jars.map((j) =>
        j.id === jarId ? { ...j, flareUntil: now + FLARE_DURATION_MS } : j
      ),
    });
    get().showToast('Flaring aktif! Koin/dtk 1.5x selama 2 menit.', 'success');
    persist(get());
    return true;
  },

  sellFish: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.fish || jar.fish.isListed) return false;
    const { coins, pearls } = getFishSellValue(jar.fish);
    const bank = Math.floor(jar.bubbleBank);

    playCoinHarvest();
    set({
      coins: state.coins + coins + bank,
      pearls: state.pearls + pearls,
      selectedJarId: null,
      jars: state.jars.map((j) =>
        j.id === jarId ? { ...j, fish: null, bubbleBank: 0, ketapangUntil: 0, flareUntil: 0 } : j
      ),
    });
    get().showToast(
      `Terjual +${coins.toLocaleString('id-ID')} Koin${pearls > 0 ? ` & +${pearls} Mutiara` : ''}!`,
      'success'
    );
    persist(get());
    return true;
  },

  sellStoredFish: (fishId) => {
    const state = get();
    const fish = state.storedFish.find((f) => f.id === fishId);
    if (!fish) return false;
    const { coins, pearls } = getFishSellValue(fish);
    playCoinHarvest();
    set({
      coins: state.coins + coins,
      pearls: state.pearls + pearls,
      storedFish: state.storedFish.filter((f) => f.id !== fishId),
    });
    get().showToast(
      `${fish.name} terjual +${coins.toLocaleString('id-ID')} Koin${pearls > 0 ? ` & +${pearls} Mutiara` : ''}!`,
      'success'
    );
    persist(get());
    return true;
  },

  storeFish: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.fish) return false;
    if (jar.fish.isListed) {
      get().showToast('Batalkan listing Pasar dulu sebelum menyimpan ikan ke Tas.', 'warn');
      return false;
    }
    const now = Date.now();
    const isUnhatched = Boolean(jar.fish.isEggPending || (jar.fish.hatchesAt && jar.fish.hatchesAt > now));
    // Jeda timer telur saat disimpan di Tas
    const savedFish: Fish = isUnhatched
      ? { ...jar.fish, isEggPending: true, hatchesAt: undefined }
      : jar.fish;

    const banked = Math.floor(jar.bubbleBank);
    playBubblePop();
    set({
      coins: state.coins + banked,
      storedFish: [savedFish, ...state.storedFish],
      jars: state.jars.map((j) =>
        j.id === jarId
          ? { ...j, fish: null, bubbleBank: 0, ketapangUntil: 0, flareUntil: 0, growthBoostUntil: 0 }
          : j
      ),
    });
    get().showToast(
      isUnhatched
        ? 'Telur disimpan ke Tas (timer menetas dijeda sampai ditaruh di toples).'
        : banked > 0
        ? `${savedFish.name} disimpan ke Tas (+${banked.toLocaleString('id-ID')} Koin dipanen otomatis)!`
        : `${savedFish.name} disimpan ke Tas!`,
      'success'
    );
    persist(get());
    return true;
  },

  placeFishFromStorage: (fishId, targetJarId) => {
    const state = get();
    const fish = state.storedFish.find((f) => f.id === fishId);
    if (!fish) return false;

    const targetJar = targetJarId
      ? state.jars.find((j) => j.id === targetJarId && !j.fish)
      : state.jars.find((j) => !j.fish);

    if (!targetJar) {
      get().showToast('Tidak ada toples kosong! Simpan ikan lain ke Tas atau buka slot baru.', 'warn');
      return false;
    }

    const now = Date.now();
    // Mulai timer menetas 30 detik begitu telur ditaruh di toples air
    const placedFish: Fish = fish.isEggPending
      ? { ...fish, isEggPending: false, hatchesAt: now + EGG_HATCH_MS }
      : fish;

    playWaterSplash();
    triggerJarRipple(targetJar.id);
    set({
      storedFish: state.storedFish.filter((f) => f.id !== fishId),
      jars: state.jars.map((j) =>
        j.id === targetJar.id
          ? { ...j, fish: placedFish, water: 100, hunger: 100, bubbleBank: 0, lastTickAt: now }
          : j
      ),
    });
    get().showToast(
      fish.isEggPending
        ? `Telur ditaruh di Toples #${targetJar.slotIndex + 1}! Menetas dalam 30 detik.`
        : `${placedFish.name} ditaruh di Toples #${targetJar.slotIndex + 1}!`,
      'success'
    );
    persist(get());
    return true;
  },

  buyUpgrade: (upgrade) => {
    const state = get();
    const cost = UPGRADE_COSTS[upgrade];
    if (upgrade === 'mirror' && state.tankUpgrades.mirror) return false;
    if (state.coins < cost) {
      get().showToast('Koin tidak cukup untuk membeli alat ini.', 'warn');
      return false;
    }
    playUpgradeChime();
    if (upgrade === 'mirror') {
      set({
        coins: state.coins - cost,
        tankUpgrades: { ...state.tankUpgrades, mirror: true },
      });
      get().showToast('Cermin Mini masuk ke Tas! Geser atau pilih ke toples untuk Flaring.', 'success');
    } else {
      set({
        coins: state.coins - cost,
        inventory: {
          ...state.inventory,
          [upgrade]: state.inventory[upgrade] + 1,
        },
      });
      get().showToast(
        upgrade === 'filter'
          ? '+1 Filter masuk ke Tas! Geser atau pilih untuk dipasang di toples.'
          : '+1 Lampu LED masuk ke Tas! Geser atau pilih untuk dipasang di toples.',
        'success'
      );
    }
    persist(get());
    return true;
  },

  installJarEquip: (jarId, kind) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar) return false;
    if (state.inventory[kind] <= 0) {
      get().showToast(kind === 'filter' ? 'Stok Filter di Tas habis!' : 'Stok Lampu LED di Tas habis!', 'warn');
      return false;
    }
    if (kind === 'filter' && jar.hasFilter) {
      get().showToast('Toples ini sudah terpasang Filter.', 'info');
      return false;
    }
    if (kind === 'ledLight' && jar.hasLed) {
      get().showToast('Toples ini sudah terpasang Lampu LED.', 'info');
      return false;
    }
    playUpgradeChime();
    triggerJarRipple(jarId);
    set({
      inventory: {
        ...state.inventory,
        [kind]: state.inventory[kind] - 1,
      },
      jars: state.jars.map((j) =>
        j.id === jarId
          ? {
              ...j,
              hasFilter: kind === 'filter' ? true : j.hasFilter,
              hasLed: kind === 'ledLight' ? true : j.hasLed,
            }
          : j
      ),
    });
    get().showToast(
      kind === 'filter'
        ? `Filter terpasang di Toples #${jar.slotIndex + 1}!`
        : `Lampu LED terpasang di Toples #${jar.slotIndex + 1}!`,
      'success'
    );
    persist(get());
    return true;
  },

  removeJarEquip: (jarId, kind) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar) return false;
    if (kind === 'filter' && !jar.hasFilter) return false;
    if (kind === 'ledLight' && !jar.hasLed) return false;
    playBubblePop();
    set({
      inventory: {
        ...state.inventory,
        [kind]: state.inventory[kind] + 1,
      },
      jars: state.jars.map((j) =>
        j.id === jarId
          ? {
              ...j,
              hasFilter: kind === 'filter' ? false : j.hasFilter,
              hasLed: kind === 'ledLight' ? false : j.hasLed,
            }
          : j
      ),
    });
    get().showToast(
      kind === 'filter'
        ? 'Filter dilepas dan dikembalikan ke Tas.'
        : 'Lampu LED dilepas dan dikembalikan ke Tas.',
      'info'
    );
    persist(get());
    return true;
  },

  buyNextSlot: () => {
    const state = get();
    if (state.unlockedSlots >= MAX_SLOTS) return false;
    const cost = getNextSlotCost(state.unlockedSlots);
    if (state.coins < cost) {
      get().showToast('Koin tidak cukup untuk membuka slot toples baru.', 'warn');
      return false;
    }
    const nextIdx = state.unlockedSlots;
    const newJar: Jar = {
      id: `jar-${nextIdx}`,
      slotIndex: nextIdx,
      fish: null,
      water: 100,
      hunger: 100,
      ketapangUntil: 0,
      flareUntil: 0,
      growthBoostUntil: 0,
      bubbleBank: 0,
      lastTickAt: Date.now(),
    };
    playUpgradeChime();
    set({
      coins: state.coins - cost,
      unlockedSlots: nextIdx + 1,
      jars: [...state.jars, newJar],
    });
    get().showToast(`Slot Toples #${nextIdx + 1} terbuka!`, 'success');
    persist(get());
    return true;
  },

  buyShopItem: (itemId) => {
    const state = get();
    const item = state.shopStock.find((s) => s.id === itemId && !s.sold);
    if (!item) return false;
    if (state.coins < item.costCoins) {
      get().showToast('Koin tidak cukup.', 'warn');
      return false;
    }

    const emptyJar = state.jars.find((j) => !j.fish);
    const weatherBonus = WEATHER_CATALOG[state.activeWeather.type].mutationBonus;

    const newFish: Fish =
      item.kind === 'egg'
        ? createFish({
            isEgg: Boolean(emptyJar),
            isEggPending: !emptyJar,
            mutationBonus: weatherBonus,
          })
        : {
            ...item.fishPreview!,
            id: uid('fish'),
            breedCount: 0,
            inMuseum: false,
            isListed: false,
            createdAt: Date.now(),
          };

    const key = getCollectionKey(newFish);
    const nextLog = state.collectionLog.includes(key)
      ? state.collectionLog
      : [...state.collectionLog, key];

    playUpgradeChime();

    if (emptyJar) {
      set({
        coins: state.coins - item.costCoins,
        shopStock: state.shopStock.map((s) => (s.id === itemId ? { ...s, sold: true } : s)),
        collectionLog: nextLog,
        jars: state.jars.map((j) =>
          j.id === emptyJar.id ? { ...j, fish: newFish, water: 100, hunger: 100, bubbleBank: 0 } : j
        ),
      });
      get().showToast(
        item.kind === 'egg'
          ? `Telur masuk Toples #${emptyJar.slotIndex + 1}! Menetas dalam 30 detik.`
          : `${newFish.name} masuk ke Toples #${emptyJar.slotIndex + 1}!`,
        'success'
      );
    } else {
      set({
        coins: state.coins - item.costCoins,
        shopStock: state.shopStock.map((s) => (s.id === itemId ? { ...s, sold: true } : s)),
        collectionLog: nextLog,
        storedFish: [newFish, ...state.storedFish],
      });
      get().showToast(
        item.kind === 'egg'
          ? 'Toples penuh — Telur disimpan ke Tas (baru menetas saat ditaruh di toples).'
          : `Toples penuh — ${newFish.name} disimpan ke Tas!`,
        'success'
      );
    }

    persist(get());
    return true;
  },

  rerollShop: () => {
    const state = get();
    const cost = getRerollCost(state.rerollCountThisHour);
    if (state.coins < cost) {
      get().showToast('Koin tidak cukup untuk reroll Toko.', 'warn');
      return false;
    }
    playBubblePop();
    set({
      coins: state.coins - cost,
      rerollCountThisHour: state.rerollCountThisHour + 1,
      shopStock: generateShopStock(),
      shopRestockAt: Date.now() + SHOP_RESTOCK_MS,
    });
    get().showToast('Stok Toko Telur & Ikan diacak ulang!', 'info');
    persist(get());
    return true;
  },

  breedPair: (refA, refB) => {
    const state = get();
    if (!refA || !refB || refA === refB) return false;

    const resolveParent = (ref: string): Fish | null => {
      if (ref.startsWith('jar:')) {
        const jid = ref.slice(4);
        return state.jars.find((j) => j.id === jid)?.fish ?? null;
      }
      if (ref.startsWith('bag:')) {
        const fid = ref.slice(4);
        return state.storedFish.find((f) => f.id === fid) ?? null;
      }
      // Fallback jika pemanggil mengirim jarId langsung
      return state.jars.find((j) => j.id === ref)?.fish ?? null;
    };

    const fishA = resolveParent(refA);
    const fishB = resolveParent(refB);
    if (!fishA || !fishB || fishA.id === fishB.id) return false;
    if (fishA.stage !== 'adult' || fishB.stage !== 'adult') {
      get().showToast('Kedua indukan harus Dewasa.', 'warn');
      return false;
    }
    if (fishA.breedCount >= MAX_BREED_COUNT || fishB.breedCount >= MAX_BREED_COUNT) {
      get().showToast('Indukan sudah mencapai batas maksimal kawin (3x).', 'warn');
      return false;
    }
    const cost = getBreedCost(fishA.generation, fishB.generation);
    if (state.coins < cost) {
      get().showToast('Koin tidak cukup untuk biaya bak kawin.', 'warn');
      return false;
    }

    const weatherBonus = WEATHER_CATALOG[state.activeWeather.type].mutationBonus;
    const child = breedFish(fishA, fishB, weatherBonus);
    const key = getCollectionKey(child);
    const nextLog = state.collectionLog.includes(key)
      ? state.collectionLog
      : [...state.collectionLog, key];
    const emptyJar = state.jars.find((j) => !j.fish);

    const parentIds = new Set([fishA.id, fishB.id]);
    const nextJars = state.jars.map((j) => {
      if (j.fish && parentIds.has(j.fish.id)) {
        return { ...j, fish: { ...j.fish, breedCount: j.fish.breedCount + 1 } };
      }
      if (emptyJar && j.id === emptyJar.id) {
        return { ...j, fish: child, water: 100, hunger: 100, bubbleBank: 0 };
      }
      return j;
    });

    let nextStored = state.storedFish.map((f) =>
      parentIds.has(f.id) ? { ...f, breedCount: f.breedCount + 1 } : f
    );
    if (!emptyJar) {
      nextStored = [child, ...nextStored];
    }

    playUpgradeChime();
    set({
      coins: state.coins - cost,
      collectionLog: nextLog,
      jars: nextJars,
      storedFish: nextStored,
    });
    get().showToast(
      emptyJar
        ? `Lahir burayak ${child.name} (${child.rarity.toUpperCase()}) di Toples #${emptyJar.slotIndex + 1}!`
        : `Lahir burayak ${child.name} (${child.rarity.toUpperCase()})! Disimpan ke Tas.`,
      'success'
    );
    persist(get());
    return true;
  },

  listFishOnMarket: (jarId, pricePearls) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.fish || jar.fish.isListed) return false;
    const band = getMarketPriceBand(jar.fish);
    if (pricePearls < band.min || pricePearls > band.max) {
      get().showToast(`Harga harus di rentang ${band.min}–${band.max} Mutiara.`, 'warn');
      return false;
    }
    const listing: MarketListing = {
      id: uid('mkt'),
      sellerName: 'Kamu',
      fish: { ...jar.fish, isListed: true },
      pricePearls,
      status: 'active',
      createdAt: Date.now(),
      isOwnListing: true,
    };
    set({
      marketListings: [listing, ...state.marketListings],
      jars: state.jars.map((j) =>
        j.id === jarId && j.fish ? { ...j, fish: { ...j.fish, isListed: true } } : j
      ),
    });
    get().showToast(`Ikan dipasang di Pasar (${pricePearls} Mutiara, pajak 10% saat laku).`, 'info');
    persist(get());
    return true;
  },

  buyMarketListing: (listingId) => {
    const state = get();
    const listing = state.marketListings.find((m) => m.id === listingId && m.status === 'active');
    if (!listing) return false;
    if (listing.isOwnListing) {
      get().showToast('Tidak bisa membeli listing sendiri.', 'warn');
      return false;
    }
    if (state.pearls < listing.pricePearls) {
      get().showToast('Mutiara tidak cukup.', 'warn');
      return false;
    }

    const tax = Math.floor(listing.pricePearls * MARKET_TAX_RATE);
    const boughtFish: Fish = { ...listing.fish, id: uid('fish'), isListed: false };
    const key = getCollectionKey(boughtFish);
    const emptyJar = state.jars.find((j) => !j.fish);

    playUpgradeChime();
    if (emptyJar) {
      set({
        pearls: state.pearls - listing.pricePearls,
        collectionLog: state.collectionLog.includes(key)
          ? state.collectionLog
          : [...state.collectionLog, key],
        marketListings: state.marketListings.map((m) =>
          m.id === listingId ? { ...m, status: 'sold' } : m
        ),
        jars: state.jars.map((j) =>
          j.id === emptyJar.id ? { ...j, fish: boughtFish, water: 100, hunger: 100, bubbleBank: 0 } : j
        ),
      });
      get().showToast(`Terbeli! ${boughtFish.name} masuk rak (pajak ${tax} Mutiara hangus).`, 'success');
    } else {
      set({
        pearls: state.pearls - listing.pricePearls,
        collectionLog: state.collectionLog.includes(key)
          ? state.collectionLog
          : [...state.collectionLog, key],
        marketListings: state.marketListings.map((m) =>
          m.id === listingId ? { ...m, status: 'sold' } : m
        ),
        storedFish: [boughtFish, ...state.storedFish],
      });
      get().showToast(`Terbeli! Toples penuh, ${boughtFish.name} disimpan ke Tas.`, 'success');
    }
    persist(get());
    return true;
  },

  cancelMarketListing: (listingId) => {
    const state = get();
    const listing = state.marketListings.find((m) => m.id === listingId && m.isOwnListing && m.status === 'active');
    if (!listing) return false;
    set({
      marketListings: state.marketListings.map((m) =>
        m.id === listingId ? { ...m, status: 'cancelled' } : m
      ),
      jars: state.jars.map((j) =>
        j.fish?.id === listing.fish.id ? { ...j, fish: { ...j.fish, isListed: false } } : j
      ),
    });
    get().showToast('Listing dibatalkan.', 'info');
    persist(get());
    return true;
  },

  resetGame: () => {
    const fresh = createInitialData();
    set({ ...fresh, selectedJarId: null, offlineSummary: null });
    saveLocalSave(fresh);
    get().showToast('Permainan direset ke awal.', 'info');
  },
}));
