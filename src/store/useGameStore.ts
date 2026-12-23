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
  ACHIEVEMENTS_CATALOG,
  ASSISTANT_SERVICES,
  CARE_COSTS,
  createFreshEquipStock,
  EGG_HATCH_MS,
  EGG_PITY_THRESHOLD,
  EQUIP_MAX_STOCK,
  EQUIP_RESTOCK_MS,
  FLARE_DURATION_MS,
  getBreedCost,
  getNextSlotCost,
  getRerollCost,
  JENTIK_BOOST_MS,
  KETAPANG_DURATION_MS,
  MARKET_TAX_RATE,
  MAX_BREED_COUNT,
  MAX_SLOTS,
  SHOP_LEVELS,
  SHOP_RESTOCK_MS,
  UPGRADE_COSTS,
  DECOR_CATALOG,
  getCurrentContestTheme,
  getCurrentWeekKey,
  getTodayDateKey,
  RACK_THEMES,
  STREAK_REWARDS,
  WEATHER_CATALOG,
  WEATHER_DURATION_MS,
} from '../data/catalog';
import { getAchievementProgress } from '../engine/achievements';
import {
  getFishIncomePerSec,
  getFishSellValue,
  getJarBubbleCap,
  getMarketPriceBand,
} from '../engine/economy';
import { breedFish, createFish, getCollectionKey, uid } from '../engine/genetics';
import { DEFAULT_GLOBAL_EVENT, submitContestEntryCloud } from '../services/cloudService';
import { loadLocalSave, saveLocalSave } from '../services/storageAdapter';
import { formatCompactId } from '../utils/format';
import {
  ActiveWeather,
  AssistantState,
  ContestSubmission,
  DailyOrder,
  DailyOrderType,
  Fish,
  GameStateData,
  GlobalEventConfig,
  GoldenBubbleEvent,
  Inventory,
  Jar,
  JarDecorType,
  LimitedEquipKey,
  MarketListing,
  RackThemeId,
  ShopLevel,
  ShopStockItem,
  TankUpgrades,
  TravelingCollectorEvent,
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
  goldenBubble: GoldenBubbleEvent | null;
  travelingCollector: TravelingCollectorEvent | null;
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
  toggleFishLock: (target: { jarId?: string; fishId?: string }) => boolean;
  careAllJars: () => { watered: number; fed: number };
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
  claimDailyOrder: (orderId: string) => boolean;
  claimDailyStreak: () => boolean;
  popGoldenBubble: () => number;
  acceptCollectorOffer: () => boolean;
  dismissCollector: () => void;
  buyDecor: (decor: 'anubias' | 'rasamala' | 'lava_rock') => boolean;
  installJarDecor: (jarId: string, decor: 'anubias' | 'rasamala' | 'lava_rock') => boolean;
  removeJarDecor: (jarId: string) => boolean;
  setRackTheme: (theme: RackThemeId) => boolean;
  submitContestFish: (jarId: string) => ContestSubmission | null;
  receiveLiveMarketFish: (fish: Fish, pricePearls: number) => boolean;
  claimMarketPayoutPearls: (netPearls: number, count: number, taxPearls: number) => void;
  removeJarFishForLiveListing: (jarId: string) => Fish | null;
  returnFishToStorage: (fish: Fish) => void;
  upgradeShopLevel: () => boolean;
  hireAssistant: (service: 'autoHarvest' | 'autoWater') => boolean;
  claimAchievement: (achievementId: string) => boolean;
  equipTitle: (title: string | null) => void;
  recordSocialVisit: (targetUserId: string, targetUsername: string) => boolean;
  adminPatchState: (patch: {
    coins?: number;
    pearls?: number;
    trophies?: number;
    shopLevel?: ShopLevel;
    eggPityCounter?: number;
    loginStreak?: number;
    rackTheme?: RackThemeId;
    unlockedSlots?: number;
    assistant?: AssistantState;
  }) => void;
  adminForceRestock: (target: 'fish' | 'equip' | 'both') => void;
  adminSpawnMiniEvent: (kind: 'golden_bubble' | 'collector_egg' | 'collector_buy') => void;
  adminResetDailyOrders: () => void;
  resetGame: () => void;
}

const DEFAULT_INVENTORY: Inventory = {
  pellet: 3,
  jentik: 1,
  ketapang: 1,
  filter: 0,
  ledLight: 0,
  anubias: 0,
  rasamala: 0,
  lava_rock: 0,
};

const NPC_SELLERS = ['RakaBetta', 'NadiaFish', 'AquaticBms', 'SuryaHalfmoon', 'KoiGaleri'];
const COLLECTOR_NAMES = ['Ko Hendra', 'Juragan Yudi', 'Bu Ratna', 'Bang Diki'];
let lastAutoSaveAt = Date.now();
let nextGoldenBubbleAt = Date.now() + 28_000;
let nextCollectorAt = Date.now() + 65_000;

function generateDailyOrders(dateKey: string): DailyOrder[] {
  const seed = dateKey.split('-').reduce((acc, s) => acc + Number(s), 0);
  const pool: Omit<DailyOrder, 'id' | 'progress' | 'claimed'>[] = [
    {
      customerName: 'Pak Budi',
      title: 'Panen 300 Koin dari sarang busa',
      type: 'harvest',
      target: 300,
      rewardCoins: 220,
      rewardPearls: 2,
    },
    {
      customerName: 'Ibu Sari',
      title: 'Beri makan ikan 3 kali',
      type: 'feed',
      target: 3,
      rewardCoins: 180,
      rewardPearls: 2,
    },
    {
      customerName: 'Mas Dimas',
      title: 'Ganti air toples 2 kali',
      type: 'water',
      target: 2,
      rewardCoins: 200,
      rewardPearls: 2,
    },
    {
      customerName: 'Teh Rina',
      title: 'Beli 1 Telur atau Ikan di Toko',
      type: 'buy_egg',
      target: 1,
      rewardCoins: 260,
      rewardPearls: 3,
    },
    {
      customerName: 'Ko Hendra',
      title: 'Kawinkan 1 pasang indukan dewasa',
      type: 'breed',
      target: 1,
      rewardCoins: 350,
      rewardPearls: 4,
    },
  ];
  const picked = [
    pool[0],
    pool[1 + (seed % 2)],
    pool[3 + (seed % 2)],
  ];
  return picked.map((o, idx) => ({
    ...o,
    id: `ord-${dateKey}-${idx}`,
    progress: 0,
    claimed: false,
  }));
}

function advanceOrders(orders: DailyOrder[] | undefined, type: DailyOrderType, delta: number): DailyOrder[] {
  const today = getTodayDateKey();
  const base = orders && orders.length > 0 ? orders : generateDailyOrders(today);
  return base.map((o) =>
    o.type === type && !o.claimed
      ? { ...o, progress: Math.min(o.target, o.progress + delta) }
      : o
  );
}

function computeContestScore(jar: Jar, fish: Fish, now: number): {
  score: number;
  tier: ContestSubmission['tier'];
} {
  const rarityPts: Record<Fish['rarity'], number> = {
    common: 35,
    uncommon: 55,
    rare: 80,
    epic: 110,
    mythic: 150,
  };
  const mutPts: Record<Fish['mutation'], number> = {
    normal: 0,
    iridescent: 22,
    albino: 32,
    biolum: 48,
  };
  const theme = getCurrentContestTheme();
  let themeBonus = 0;
  if (theme.bonusTail && (fish.tail === theme.bonusTail || (theme.bonusTail === 'halfmoon' && fish.tail === 'rosetail'))) {
    themeBonus = 30;
  } else if (theme.bonusPattern && (fish.pattern === theme.bonusPattern || (theme.bonusPattern === 'koi' && fish.pattern === 'marble'))) {
    themeBonus = 30;
  } else if (theme.bonusMutationOnly && fish.mutation !== 'normal') {
    themeBonus = 35;
  }
  const genBonus = Math.min(30, (fish.generation - 1) * 8);
  const waterBonus = Math.round((jar.water / 100) * 15);
  const flareBonus = now < jar.flareUntil ? 25 : 0;
  const ketapangBonus = now < jar.ketapangUntil ? 15 : 0;
  const decorBonus = jar.decor && jar.decor !== 'none' ? 10 : 0;

  const score =
    rarityPts[fish.rarity] +
    mutPts[fish.mutation] +
    themeBonus +
    genBonus +
    waterBonus +
    flareBonus +
    ketapangBonus +
    decorBonus;

  const tier: ContestSubmission['tier'] =
    score >= 180 ? 'Grand Champion' : score >= 135 ? 'Gold' : score >= 95 ? 'Silver' : 'Bronze';

  return { score, tier };
}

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
      eggVariant: 'regular',
      label: 'Telur Cupang Acak',
      costCoins: CARE_COSTS.eggRegular,
      maxStock: 5,
      remainingStock: 5,
      sold: false,
    },
    {
      id: uid('shop'),
      kind: 'egg',
      eggVariant: 'nusantara',
      label: 'Telur Seri Nusantara',
      costCoins: CARE_COSTS.eggNusantara,
      maxStock: 3,
      remainingStock: 3,
      sold: false,
    },
    {
      id: uid('shop'),
      kind: 'fish',
      label: `${f1.name} (${f1.rarity})`,
      costCoins: costMap[f1.rarity],
      maxStock: 2,
      remainingStock: 2,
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
      maxStock: 2,
      remainingStock: 2,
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
      maxStock: 1,
      remainingStock: 1,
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
    dailyOrderDate: getTodayDateKey(),
    dailyOrders: generateDailyOrders(getTodayDateKey()),
    loginStreak: 0,
    lastCheckInDate: '',
    rackTheme: 'teak',
    trophies: 0,
    contestSubmission: null,
    eggPityCounter: 0,
    equipRestockAt: now + EQUIP_RESTOCK_MS,
    equipStockRemaining: createFreshEquipStock(),
    shopLevel: 1,
    assistant: { autoHarvestUntil: 0, autoWaterUntil: 0 },
    claimedAchievements: [],
    equippedTitle: null,
    totalHarvestedCoins: 0,
    totalBredCount: 0,
    visitedTodayDate: getTodayDateKey(),
    visitedTodayIds: [],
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

  const shopLvl: ShopLevel = saved.shopLevel === 2 || saved.shopLevel === 3 ? saved.shopLevel : 1;
  const jars = saved.jars.map((jar) => {
    if (!jar.fish) return { ...jar, lastTickAt: now };
    const rate = getFishIncomePerSec(jar, jar.fish, saved.tankUpgrades, collectionCount, now, 'sunny', 1, shopLvl);
    const cap = getJarBubbleCap(jar, jar.fish, saved.tankUpgrades, collectionCount, now, 'sunny', 1, shopLvl);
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
    anubias: saved.inventory?.anubias ?? 0,
    rasamala: saved.inventory?.rasamala ?? 0,
    lava_rock: saved.inventory?.lava_rock ?? 0,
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
      dailyOrderDate: saved.dailyOrderDate === getTodayDateKey() ? saved.dailyOrderDate : getTodayDateKey(),
      dailyOrders:
        saved.dailyOrderDate === getTodayDateKey() && saved.dailyOrders?.length
          ? saved.dailyOrders
          : generateDailyOrders(getTodayDateKey()),
      loginStreak: saved.loginStreak ?? 0,
      lastCheckInDate: saved.lastCheckInDate ?? '',
      rackTheme: saved.rackTheme ?? 'teak',
      trophies: saved.trophies ?? 0,
      contestSubmission:
        saved.contestSubmission?.weekKey === getCurrentWeekKey() ? saved.contestSubmission : null,
      eggPityCounter: saved.eggPityCounter ?? 0,
      equipRestockAt:
        saved.equipRestockAt && saved.equipRestockAt > now
          ? saved.equipRestockAt
          : now + EQUIP_RESTOCK_MS,
      equipStockRemaining:
        saved.equipRestockAt && saved.equipRestockAt > now && saved.equipStockRemaining
          ? { ...createFreshEquipStock(), ...saved.equipStockRemaining }
          : createFreshEquipStock(),
      shopLevel: shopLvl,
      assistant: saved.assistant ?? { autoHarvestUntil: 0, autoWaterUntil: 0 },
      claimedAchievements: saved.claimedAchievements ?? [],
      equippedTitle: saved.equippedTitle ?? null,
      totalHarvestedCoins: saved.totalHarvestedCoins ?? 0,
      totalBredCount: saved.totalBredCount ?? 0,
      visitedTodayDate:
        saved.visitedTodayDate === getTodayDateKey() ? saved.visitedTodayDate : getTodayDateKey(),
      visitedTodayIds:
        saved.visitedTodayDate === getTodayDateKey() ? (saved.visitedTodayIds ?? []) : [],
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
    dailyOrderDate: state.dailyOrderDate ?? getTodayDateKey(),
    dailyOrders: state.dailyOrders ?? generateDailyOrders(getTodayDateKey()),
    loginStreak: state.loginStreak ?? 0,
    lastCheckInDate: state.lastCheckInDate ?? '',
    rackTheme: state.rackTheme ?? 'teak',
    trophies: state.trophies ?? 0,
    contestSubmission: state.contestSubmission ?? null,
    eggPityCounter: state.eggPityCounter ?? 0,
    equipRestockAt: state.equipRestockAt ?? Date.now() + EQUIP_RESTOCK_MS,
    equipStockRemaining: state.equipStockRemaining ?? createFreshEquipStock(),
    shopLevel: state.shopLevel ?? 1,
    assistant: state.assistant ?? { autoHarvestUntil: 0, autoWaterUntil: 0 },
    claimedAchievements: state.claimedAchievements ?? [],
    equippedTitle: state.equippedTitle ?? null,
    totalHarvestedCoins: state.totalHarvestedCoins ?? 0,
    totalBredCount: state.totalBredCount ?? 0,
    visitedTodayDate: state.visitedTodayDate ?? getTodayDateKey(),
    visitedTodayIds: state.visitedTodayIds ?? [],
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
  goldenBubble: null,
  travelingCollector: null,

  setSession: (session) => set({ session }),

  applyGlobalEvent: (cfg) => {
    const now = Date.now();
    const shouldOverrideWeather = cfg.weatherStartedBy === 'admin' && cfg.weatherEndsAt > now;
    set((s) => {
      let nextWeather = s.activeWeather;
      if (shouldOverrideWeather) {
        nextWeather = { type: cfg.weatherType, endsAt: cfg.weatherEndsAt, startedBy: 'admin' };
      } else if (s.activeWeather.startedBy === 'admin') {
        // Admin baru saja mereset/menghentikan cuaca event -> kembalikan ke cuaca normal
        nextWeather = {
          type: cfg.weatherType || 'sunny',
          endsAt: now + WEATHER_DURATION_MS,
          startedBy: 'auto',
        };
      }
      return {
        globalEvent: cfg,
        activeWeather: nextWeather,
      };
    });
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
    const today = getTodayDateKey();
    const shopLvl: ShopLevel = saved.shopLevel === 2 || saved.shopLevel === 3 ? saved.shopLevel : 1;
    const collectionCount = (saved.collectionLog ?? []).length;
    const elapsedSec = Math.min(8 * 3600, Math.max(0, (now - (saved.lastSavedAt || now)) / 1000));
    let totalOfflineAdded = 0;

    const hydratedJars = saved.jars.map((jar) => {
      if (!jar.fish) return { ...jar, lastTickAt: now };
      const rate = getFishIncomePerSec(jar, jar.fish, saved.tankUpgrades, collectionCount, now, 'sunny', 1, shopLvl);
      const cap = getJarBubbleCap(jar, jar.fish, saved.tankUpgrades, collectionCount, now, 'sunny', 1, shopLvl);
      const nextBank = Math.min(cap, jar.bubbleBank + rate * elapsedSec * 0.5);
      totalOfflineAdded += Math.max(0, nextBank - jar.bubbleBank);
      return { ...jar, bubbleBank: nextBank, lastTickAt: now };
    });

    const cloudOfflineSummary =
      elapsedSec >= 60 && Math.floor(totalOfflineAdded) >= 5
        ? { awaySec: Math.floor(elapsedSec), coinsAdded: Math.floor(totalOfflineAdded) }
        : null;

    const nextData: GameStateData = {
      ...saved,
      inventory: {
        ...DEFAULT_INVENTORY,
        ...(saved.inventory ?? {}),
      },
      tutorialCompleted: hasPlayedBefore,
      dailyOrderDate: saved.dailyOrderDate === today ? saved.dailyOrderDate : today,
      dailyOrders:
        saved.dailyOrderDate === today && saved.dailyOrders?.length
          ? saved.dailyOrders
          : generateDailyOrders(today),
      loginStreak: saved.loginStreak ?? 0,
      lastCheckInDate: saved.lastCheckInDate ?? '',
      rackTheme: saved.rackTheme ?? 'teak',
      trophies: saved.trophies ?? 0,
      contestSubmission:
        saved.contestSubmission?.weekKey === getCurrentWeekKey() ? saved.contestSubmission : null,
      eggPityCounter: saved.eggPityCounter ?? 0,
      equipRestockAt:
        saved.equipRestockAt && saved.equipRestockAt > now
          ? saved.equipRestockAt
          : now + EQUIP_RESTOCK_MS,
      equipStockRemaining:
        saved.equipRestockAt && saved.equipRestockAt > now && saved.equipStockRemaining
          ? { ...createFreshEquipStock(), ...saved.equipStockRemaining }
          : createFreshEquipStock(),
      shopLevel: shopLvl,
      assistant: saved.assistant ?? { autoHarvestUntil: 0, autoWaterUntil: 0 },
      claimedAchievements: saved.claimedAchievements ?? [],
      equippedTitle: saved.equippedTitle ?? null,
      totalHarvestedCoins: saved.totalHarvestedCoins ?? 0,
      totalBredCount: saved.totalBredCount ?? 0,
      visitedTodayDate: saved.visitedTodayDate === today ? saved.visitedTodayDate : today,
      visitedTodayIds: saved.visitedTodayDate === today ? (saved.visitedTodayIds ?? []) : [],
      lastSavedAt: now,
      jars: hydratedJars,
    };
    set({
      ...nextData,
      offlineSummary: cloudOfflineSummary,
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
    const shopLvl: ShopLevel = state.shopLevel ?? 1;
    const assistant: AssistantState = state.assistant ?? { autoHarvestUntil: 0, autoWaterUntil: 0 };
    const canAutoHarvest = now < assistant.autoHarvestUntil;
    const canAutoWater = now < assistant.autoWaterUntil;
    let autoHarvestedCoins = 0;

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
          eventMult,
          shopLvl
        );
        const cap = getJarBubbleCap(
          jar,
          fish,
          state.tankUpgrades,
          collectionCount,
          now,
          nextWeather.type,
          eventMult,
          shopLvl
        );
        nextBank = Math.min(cap, jar.bubbleBank + rate * deltaSec);

        const filterFactor = jar.hasFilter ? 0.4 : 1.0;
        const anubiasFactor = jar.decor === 'anubias' ? 0.8 : 1.0;
        const weatherWaterFactor = weatherMeta.waterDecayMult;
        nextWater = Math.max(5, jar.water - 0.14 * filterFactor * anubiasFactor * weatherWaterFactor * deltaSec);
        nextHunger = Math.max(5, jar.hunger - 0.18 * deltaSec);

        // Kang Ujang Asisten: Auto-Panen saat busa >= 60% kapasitas
        if (canAutoHarvest && cap > 0 && nextBank >= cap * 0.6) {
          const amt = Math.floor(nextBank);
          if (amt > 0) {
            autoHarvestedCoins += amt;
            nextBank -= amt;
            triggerJarSparkles(jar.id, 4);
          }
        }

        // Kang Ujang Asisten: Auto-Ganti Air saat air < 45%
        if (canAutoWater && nextWater < 45) {
          nextWater = 100;
          triggerJarRipple(jar.id);
        }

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

    // 4. Shop restock, equip restock & reroll reset
    let nextShopStock = state.shopStock;
    let nextRestockAt = state.shopRestockAt;
    if (now >= state.shopRestockAt) {
      nextShopStock = generateShopStock();
      nextRestockAt = now + SHOP_RESTOCK_MS;
    }

    let nextEquipStock = state.equipStockRemaining ?? createFreshEquipStock();
    let nextEquipRestockAt = state.equipRestockAt ?? now + EQUIP_RESTOCK_MS;
    if (now >= nextEquipRestockAt) {
      nextEquipStock = createFreshEquipStock();
      nextEquipRestockAt = now + EQUIP_RESTOCK_MS;
    }

    let nextRerollCount = state.rerollCountThisHour;
    let nextRerollReset = state.rerollResetAt;
    if (now >= state.rerollResetAt) {
      nextRerollCount = 0;
      nextRerollReset = now + 3600 * 1000;
    }

    // 4b. Golden Bubble spawn/expire
    let nextGolden = state.goldenBubble;
    if (nextGolden && now >= nextGolden.expiresAt) {
      nextGolden = null;
    } else if (!nextGolden && now >= nextGoldenBubbleAt) {
      const eligible = updatedJars.filter(
        (j) => j.fish && !j.fish.isEggPending && !(j.fish.hatchesAt && j.fish.hatchesAt > now) && !j.fish.isListed
      );
      if (eligible.length > 0) {
        const picked = eligible[Math.floor(Math.random() * eligible.length)];
        const rate = getFishIncomePerSec(
          picked,
          picked.fish,
          state.tankUpgrades,
          collectionCount,
          now,
          nextWeather.type,
          state.globalEvent.eventActive ? state.globalEvent.eventIncomeMult : 1,
          shopLvl
        );
        nextGolden = {
          jarId: picked.id,
          expiresAt: now + 13_000,
          bonusCoins: Math.max(45, Math.round(rate * 45)),
          bonusPearl: Math.random() < 0.35,
        };
      }
      nextGoldenBubbleAt = now + 45_000 + Math.floor(Math.random() * 25_000);
    }

    // 4c. Traveling Collector spawn/expire
    let nextCollector = state.travelingCollector;
    if (nextCollector && now >= nextCollector.expiresAt) {
      nextCollector = null;
    } else if (!nextCollector && now >= nextCollectorAt) {
      const adultJars = updatedJars.filter(
        (j) => j.fish && j.fish.stage === 'adult' && !j.fish.isListed && !j.fish.locked && !j.fish.isEggPending
      );
      const colName = COLLECTOR_NAMES[Math.floor(Math.random() * COLLECTOR_NAMES.length)];
      if (adultJars.length >= 2 && Math.random() < 0.45) {
        const targetJar = adultJars[Math.floor(Math.random() * adultJars.length)];
        const baseVal = getFishSellValue(targetJar.fish!);
        nextCollector = {
          id: uid('col'),
          name: colName,
          kind: 'buy_fish',
          expiresAt: now + 55_000,
          targetJarId: targetJar.id,
          fishName: targetJar.fish!.name,
          offerCoins: Math.round(baseVal.coins * 1.6),
          offerPearls: Math.max(1, baseVal.pearls + 1),
        };
      } else {
        const rareRoll: Fish['rarity'] = Math.random() < 0.3 ? 'epic' : 'rare';
        nextCollector = {
          id: uid('col'),
          name: colName,
          kind: 'offer_egg',
          expiresAt: now + 55_000,
          guaranteedRarity: rareRoll,
          costCoins: rareRoll === 'epic' ? 1800 : 520,
        };
      }
      nextCollectorAt = now + 95_000 + Math.floor(Math.random() * 35_000);
    }

    // 4d. Refresh daily orders if midnight crossed
    const todayKey = getTodayDateKey();
    const nextOrderDate = state.dailyOrderDate === todayKey ? state.dailyOrderDate : todayKey;
    let nextOrders =
      state.dailyOrderDate === todayKey && state.dailyOrders?.length
        ? state.dailyOrders
        : generateDailyOrders(todayKey);
    if (autoHarvestedCoins > 0) {
      nextOrders = advanceOrders(nextOrders, 'harvest', autoHarvestedCoins);
    }

    set({
      coins: state.coins + autoHarvestedCoins,
      totalHarvestedCoins: (state.totalHarvestedCoins ?? 0) + autoHarvestedCoins,
      jars: updatedJars,
      pearls: nextPearls,
      marketListings: nextListings,
      shopStock: nextShopStock,
      shopRestockAt: nextRestockAt,
      equipStockRemaining: nextEquipStock,
      equipRestockAt: nextEquipRestockAt,
      rerollCountThisHour: nextRerollCount,
      rerollResetAt: nextRerollReset,
      activeWeather: nextWeather,
      goldenBubble: nextGolden,
      travelingCollector: nextCollector,
      dailyOrderDate: nextOrderDate,
      dailyOrders: nextOrders,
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
      totalHarvestedCoins: (state.totalHarvestedCoins ?? 0) + amount,
      dailyOrders: advanceOrders(state.dailyOrders, 'harvest', amount),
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
    set({
      coins: state.coins + total,
      totalHarvestedCoins: (state.totalHarvestedCoins ?? 0) + total,
      jars: updated,
      offlineSummary: null,
      dailyOrders: advanceOrders(state.dailyOrders, 'harvest', total),
    });
    get().showToast(`Panen +${formatCompactId(total)} Koin dari sarang busa!`, 'success');
    persist(get());
    return total;
  },

  buyConsumable: (item, qty = 1) => {
    const state = get();
    const labels: Record<'pellet' | 'jentik' | 'ketapang', string> = {
      pellet: 'Pelet',
      jentik: 'Jentik Nyamuk',
      ketapang: 'Daun Ketapang',
    };
    const stockMap = state.equipStockRemaining ?? createFreshEquipStock();
    if (item === 'jentik' || item === 'ketapang') {
      const rem = stockMap[item] ?? EQUIP_MAX_STOCK[item];
      if (rem < qty) {
        get().showToast(
          rem <= 0
            ? `Stok ${labels[item]} habis! Tunggu restok Toko Alat.`
            : `Stok ${labels[item]} tinggal ${rem} sebelum restok.`,
          'warn'
        );
        return false;
      }
    }
    const unitCost = CARE_COSTS[item];
    const totalCost = unitCost * qty;
    if (state.coins < totalCost) {
      get().showToast('Koin tidak cukup untuk membeli item ini.', 'warn');
      return false;
    }
    playUpgradeChime();
    const nextStock = { ...stockMap };
    if (item === 'jentik' || item === 'ketapang') {
      nextStock[item] = Math.max(0, (stockMap[item] ?? EQUIP_MAX_STOCK[item]) - qty);
    }
    set({
      coins: state.coins - totalCost,
      equipStockRemaining: nextStock,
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
      dailyOrders: advanceOrders(state.dailyOrders, 'feed', 1),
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
      dailyOrders: advanceOrders(state.dailyOrders, 'water', 1),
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
    get().showToast('Daun Ketapang dipasang! Koin/s 1.5x selama 5 menit.', 'success');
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
    get().showToast('Flaring aktif! Koin/s 1.5x selama 2 menit.', 'success');
    persist(get());
    return true;
  },

  sellFish: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.fish || jar.fish.isListed) return false;
    if (jar.fish.locked) {
      get().showToast(`${jar.fish.name} sedang dikunci! Buka kunci dulu untuk menjual.`, 'warn');
      return false;
    }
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
      `Terjual +${formatCompactId(coins)} Koin${pearls > 0 ? ` & +${formatCompactId(pearls)} Mutiara` : ''}!`,
      'success'
    );
    persist(get());
    return true;
  },

  sellStoredFish: (fishId) => {
    const state = get();
    const fish = state.storedFish.find((f) => f.id === fishId);
    if (!fish) return false;
    if (fish.locked) {
      get().showToast(`${fish.name} sedang dikunci! Buka kunci dulu untuk menjual.`, 'warn');
      return false;
    }
    const { coins, pearls } = getFishSellValue(fish);
    playCoinHarvest();
    set({
      coins: state.coins + coins,
      pearls: state.pearls + pearls,
      storedFish: state.storedFish.filter((f) => f.id !== fishId),
    });
    get().showToast(
      `${fish.name} terjual +${formatCompactId(coins)} Koin${pearls > 0 ? ` & +${formatCompactId(pearls)} Mutiara` : ''}!`,
      'success'
    );
    persist(get());
    return true;
  },

  toggleFishLock: ({ jarId, fishId }) => {
    const state = get();
    if (jarId) {
      const jar = state.jars.find((j) => j.id === jarId);
      if (!jar?.fish) return false;
      const nextLocked = !jar.fish.locked;
      playBubblePop();
      set({
        jars: state.jars.map((j) =>
          j.id === jarId && j.fish ? { ...j, fish: { ...j.fish, locked: nextLocked } } : j
        ),
      });
      get().showToast(
        nextLocked ? `${jar.fish.name} dikunci (aman dari jual & pasar).` : `Kunci ${jar.fish.name} dibuka.`,
        'info'
      );
      persist(get());
      return true;
    }
    if (fishId) {
      const fish = state.storedFish.find((f) => f.id === fishId);
      if (!fish) return false;
      const nextLocked = !fish.locked;
      playBubblePop();
      set({
        storedFish: state.storedFish.map((f) =>
          f.id === fishId ? { ...f, locked: nextLocked } : f
        ),
      });
      get().showToast(
        nextLocked ? `${fish.name} dikunci (aman dari jual).` : `Kunci ${fish.name} dibuka.`,
        'info'
      );
      persist(get());
      return true;
    }
    return false;
  },

  careAllJars: () => {
    const state = get();
    const now = Date.now();
    let remCoins = state.coins;
    let remPellets = state.inventory.pellet;
    let watered = 0;
    let fed = 0;
    let skippedWaterCoins = false;
    let skippedFeedPellets = false;

    const isActiveFishJar = (j: Jar) =>
      Boolean(j.fish && !j.fish.isEggPending && !(j.fish.hatchesAt && j.fish.hatchesAt > now) && !j.fish.isListed);

    const waterQueue = state.jars
      .filter((j) => isActiveFishJar(j) && j.water < 75)
      .sort((a, b) => a.water - b.water)
      .map((j) => j.id);
    const waterSet = new Set<string>();
    for (const jid of waterQueue) {
      if (remCoins >= CARE_COSTS.waterChange) {
        remCoins -= CARE_COSTS.waterChange;
        waterSet.add(jid);
        watered += 1;
      } else {
        skippedWaterCoins = true;
      }
    }

    const feedQueue = state.jars
      .filter((j) => isActiveFishJar(j) && j.hunger < 75)
      .sort((a, b) => a.hunger - b.hunger)
      .map((j) => j.id);
    const feedSet = new Set<string>();
    for (const jid of feedQueue) {
      if (remPellets >= 1) {
        remPellets -= 1;
        feedSet.add(jid);
        fed += 1;
      } else {
        skippedFeedPellets = true;
      }
    }

    if (watered === 0 && fed === 0) {
      if (skippedWaterCoins || skippedFeedPellets) {
        get().showToast(
          skippedFeedPellets && skippedWaterCoins
            ? 'Koin & stok Pelet tidak cukup untuk merawat toples.'
            : skippedFeedPellets
              ? 'Stok Pelet di Tas habis! Beli dulu di Toko Alat.'
              : 'Koin tidak cukup untuk ganti air toples.',
          'warn'
        );
      } else {
        get().showToast('Semua toples sudah bersih & ikan kenyang!', 'info');
      }
      return { watered: 0, fed: 0 };
    }

    const nextJars = state.jars.map((j) => {
      let next = j;
      if (waterSet.has(j.id)) {
        triggerJarRipple(j.id);
        next = { ...next, water: 100 };
      }
      if (feedSet.has(j.id)) {
        triggerJarPellets(j.id, 5);
        next = { ...next, hunger: Math.min(100, next.hunger + 40) };
      }
      return next;
    });

    let nextOrders = state.dailyOrders;
    if (watered > 0) nextOrders = advanceOrders(nextOrders, 'water', watered);
    if (fed > 0) nextOrders = advanceOrders(nextOrders, 'feed', fed);

    if (watered > 0) playWaterSplash();
    else playFeedPlop();

    set({
      coins: remCoins,
      inventory: { ...state.inventory, pellet: remPellets },
      dailyOrders: nextOrders,
      jars: nextJars,
    });

    const parts: string[] = [];
    if (watered > 0) parts.push(`${watered} toples diganti air`);
    if (fed > 0) parts.push(`${fed} ikan diberi Pelet`);
    const warnSuffix = skippedFeedPellets ? ' (Pelet habis)' : skippedWaterCoins ? ' (Koin kurang)' : '';
    get().showToast(`Rawat Semua: ${parts.join(' & ')}!${warnSuffix}`, 'success');
    persist(get());
    return { watered, fed };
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
        ? `${savedFish.name} disimpan ke Tas (+${formatCompactId(banked)} Koin dipanen otomatis)!`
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
    const stockMap = state.equipStockRemaining ?? createFreshEquipStock();
    if (upgrade === 'filter' || upgrade === 'ledLight') {
      const rem = stockMap[upgrade] ?? EQUIP_MAX_STOCK[upgrade];
      if (rem <= 0) {
        get().showToast(
          `Stok ${upgrade === 'filter' ? 'Filter' : 'Lampu LED'} habis! Tunggu restok Toko Alat.`,
          'warn'
        );
        return false;
      }
    }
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
      const key = upgrade as LimitedEquipKey;
      set({
        coins: state.coins - cost,
        equipStockRemaining: {
          ...stockMap,
          [key]: Math.max(0, (stockMap[key] ?? EQUIP_MAX_STOCK[key]) - 1),
        },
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
    const rem = item.remainingStock ?? (item.sold ? 0 : 1);
    if (rem <= 0) {
      get().showToast('Stok item ini sudah habis! Tunggu restok atau acak ulang.', 'warn');
      return false;
    }
    if (state.coins < item.costCoins) {
      get().showToast('Koin tidak cukup.', 'warn');
      return false;
    }

    const emptyJar = state.jars.find((j) => !j.fish);
    const weatherBonus = WEATHER_CATALOG[state.activeWeather.type].mutationBonus;

    let nextPity = state.eggPityCounter ?? 0;
    let triggeredPity = false;
    if (item.kind === 'egg') {
      nextPity += 1;
      if (nextPity >= EGG_PITY_THRESHOLD) {
        triggeredPity = true;
        nextPity = 0;
      }
    }

    const newFish: Fish =
      item.kind === 'egg'
        ? createFish({
            isEgg: Boolean(emptyJar),
            isEggPending: !emptyJar,
            mutationBonus: weatherBonus,
            variant: item.eggVariant ?? 'regular',
            guaranteedPity: triggeredPity,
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

    const nextShopStock = state.shopStock.map((s) => {
      if (s.id !== itemId) return s;
      const nextRem = Math.max(0, (s.remainingStock ?? 1) - 1);
      return { ...s, remainingStock: nextRem, sold: nextRem <= 0 };
    });

    playUpgradeChime();

    if (emptyJar) {
      set({
        coins: state.coins - item.costCoins,
        eggPityCounter: nextPity,
        shopStock: nextShopStock,
        collectionLog: nextLog,
        dailyOrders: advanceOrders(state.dailyOrders, 'buy_egg', 1),
        jars: state.jars.map((j) =>
          j.id === emptyJar.id ? { ...j, fish: newFish, water: 100, hunger: 100, bubbleBank: 0 } : j
        ),
      });
      get().showToast(
        triggeredPity
          ? `PITY AKTIF! Telur Epic/Mythic + Mutasi masuk Toples #${emptyJar.slotIndex + 1}!`
          : item.kind === 'egg'
            ? `${item.label} masuk Toples #${emptyJar.slotIndex + 1}! Menetas dalam 30 detik.`
            : `${newFish.name} masuk ke Toples #${emptyJar.slotIndex + 1}!`,
        'success'
      );
    } else {
      set({
        coins: state.coins - item.costCoins,
        eggPityCounter: nextPity,
        shopStock: nextShopStock,
        collectionLog: nextLog,
        dailyOrders: advanceOrders(state.dailyOrders, 'buy_egg', 1),
        storedFish: [newFish, ...state.storedFish],
      });
      get().showToast(
        triggeredPity
          ? 'PITY AKTIF! Telur Epic/Mythic + Mutasi disimpan ke Tas!'
          : item.kind === 'egg'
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
      totalBredCount: (state.totalBredCount ?? 0) + 1,
      collectionLog: nextLog,
      dailyOrders: advanceOrders(state.dailyOrders, 'breed', 1),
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
    if (jar.fish.locked) {
      get().showToast(`${jar.fish.name} sedang dikunci! Buka kunci dulu sebelum masuk Pasar.`, 'warn');
      return false;
    }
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

  claimDailyOrder: (orderId) => {
    const state = get();
    const order = (state.dailyOrders ?? []).find((o) => o.id === orderId);
    if (!order || order.claimed || order.progress < order.target) return false;
    playUpgradeChime();
    set({
      coins: state.coins + order.rewardCoins,
      pearls: state.pearls + order.rewardPearls,
      dailyOrders: (state.dailyOrders ?? []).map((o) =>
        o.id === orderId ? { ...o, claimed: true } : o
      ),
    });
    get().showToast(
      `Pesanan ${order.customerName} selesai! +${order.rewardCoins} Koin & +${order.rewardPearls} Mutiara.`,
      'success'
    );
    persist(get());
    return true;
  },

  claimDailyStreak: () => {
    const state = get();
    const today = getTodayDateKey();
    if (state.lastCheckInDate === today) {
      get().showToast('Daily Login hari ini sudah diklaim!', 'info');
      return false;
    }
    const nextDay = ((state.loginStreak ?? 0) % 7) + 1;
    const reward = STREAK_REWARDS[nextDay - 1];
    const nextInv = { ...state.inventory };
    let nextJars = state.jars;
    let nextStored = state.storedFish;
    let nextLog = state.collectionLog;

    if (reward.item === 'epic_egg') {
      const emptyJar = state.jars.find((j) => !j.fish);
      const epicFish = createFish({
        rarity: 'epic',
        isEgg: Boolean(emptyJar),
        isEggPending: !emptyJar,
        mutationBonus: 18,
      });
      const key = getCollectionKey(epicFish);
      if (!nextLog.includes(key)) nextLog = [...nextLog, key];
      if (emptyJar) {
        nextJars = state.jars.map((j) =>
          j.id === emptyJar.id ? { ...j, fish: epicFish, water: 100, hunger: 100, bubbleBank: 0 } : j
        );
      } else {
        nextStored = [epicFish, ...state.storedFish];
      }
    } else if (reward.item && reward.itemQty) {
      nextInv[reward.item] = (nextInv[reward.item] ?? 0) + reward.itemQty;
    }

    playUpgradeChime();
    set({
      coins: state.coins + reward.coins,
      pearls: state.pearls + reward.pearls,
      inventory: nextInv,
      jars: nextJars,
      storedFish: nextStored,
      collectionLog: nextLog,
      loginStreak: nextDay,
      lastCheckInDate: today,
    });
    get().showToast(`Daily Login Hari ke-${nextDay} diklaim: ${reward.label}!`, 'success');
    persist(get());
    return true;
  },

  popGoldenBubble: () => {
    const state = get();
    const gb = state.goldenBubble;
    if (!gb) return 0;
    playUpgradeChime();
    triggerJarSparkles(gb.jarId, 16);
    set({
      coins: state.coins + gb.bonusCoins,
      totalHarvestedCoins: (state.totalHarvestedCoins ?? 0) + gb.bonusCoins,
      pearls: state.pearls + (gb.bonusPearl ? 1 : 0),
      goldenBubble: null,
      dailyOrders: advanceOrders(state.dailyOrders, 'harvest', gb.bonusCoins),
    });
    get().showToast(
      `Gelembung Emas! +${formatCompactId(gb.bonusCoins)} Koin${gb.bonusPearl ? ' & +1 Mutiara!' : '!'}`,
      'success'
    );
    persist(get());
    return gb.bonusCoins;
  },

  acceptCollectorOffer: () => {
    const state = get();
    const col = state.travelingCollector;
    if (!col) return false;
    if (col.kind === 'offer_egg' && col.costCoins && col.guaranteedRarity) {
      if (state.coins < col.costCoins) {
        get().showToast('Koin tidak cukup untuk Telur Misteri ini.', 'warn');
        return false;
      }
      const emptyJar = state.jars.find((j) => !j.fish);
      const newFish = createFish({
        rarity: col.guaranteedRarity,
        isEgg: Boolean(emptyJar),
        isEggPending: !emptyJar,
        mutationBonus: 15,
      });
      const key = getCollectionKey(newFish);
      const nextLog = state.collectionLog.includes(key)
        ? state.collectionLog
        : [...state.collectionLog, key];
      playUpgradeChime();
      set({
        coins: state.coins - col.costCoins,
        collectionLog: nextLog,
        travelingCollector: null,
        dailyOrders: advanceOrders(state.dailyOrders, 'buy_egg', 1),
        jars: emptyJar
          ? state.jars.map((j) =>
              j.id === emptyJar.id ? { ...j, fish: newFish, water: 100, hunger: 100, bubbleBank: 0 } : j
            )
          : state.jars,
        storedFish: emptyJar ? state.storedFish : [newFish, ...state.storedFish],
      });
      get().showToast(`Telur dari ${col.name} berhasil dibeli!`, 'success');
      persist(get());
      return true;
    }

    if (col.kind === 'buy_fish' && col.targetJarId && col.offerCoins) {
      const jar = state.jars.find((j) => j.id === col.targetJarId);
      if (!jar?.fish) {
        set({ travelingCollector: null });
        return false;
      }
      const bank = Math.floor(jar.bubbleBank);
      playCoinHarvest();
      set({
        coins: state.coins + col.offerCoins + bank,
        pearls: state.pearls + (col.offerPearls ?? 0),
        travelingCollector: null,
        jars: state.jars.map((j) =>
          j.id === col.targetJarId ? { ...j, fish: null, bubbleBank: 0, ketapangUntil: 0, flareUntil: 0 } : j
        ),
      });
      get().showToast(
        `${col.name} membeli ${col.fishName} seharga +${formatCompactId(col.offerCoins)} Koin & +${col.offerPearls ?? 0} Mutiara!`,
        'success'
      );
      persist(get());
      return true;
    }
    return false;
  },

  dismissCollector: () => set({ travelingCollector: null }),

  buyDecor: (decor) => {
    const state = get();
    const meta = DECOR_CATALOG[decor];
    const stockMap = state.equipStockRemaining ?? createFreshEquipStock();
    const rem = stockMap[decor] ?? EQUIP_MAX_STOCK[decor];
    if (rem <= 0) {
      get().showToast(`Stok ${meta.label} habis! Tunggu restok Toko Alat.`, 'warn');
      return false;
    }
    if (state.coins < meta.cost) {
      get().showToast('Koin tidak cukup untuk dekorasi ini.', 'warn');
      return false;
    }
    playUpgradeChime();
    set({
      coins: state.coins - meta.cost,
      equipStockRemaining: {
        ...stockMap,
        [decor]: Math.max(0, rem - 1),
      },
      inventory: {
        ...state.inventory,
        [decor]: (state.inventory[decor] ?? 0) + 1,
      },
    });
    get().showToast(`+1 ${meta.label} masuk ke Tas! Geser ke toples untuk memasang.`, 'success');
    persist(get());
    return true;
  },

  installJarDecor: (jarId, decor) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar) return false;
    if ((state.inventory[decor] ?? 0) <= 0) {
      get().showToast('Stok dekorasi di Tas habis!', 'warn');
      return false;
    }
    if (jar.decor === decor) {
      get().showToast('Dekorasi ini sudah terpasang di toples ini.', 'info');
      return false;
    }
    const nextInv = { ...state.inventory, [decor]: state.inventory[decor] - 1 };
    if (jar.decor && jar.decor !== 'none') {
      nextInv[jar.decor] = (nextInv[jar.decor] ?? 0) + 1;
    }
    playUpgradeChime();
    triggerJarRipple(jarId);
    set({
      inventory: nextInv,
      jars: state.jars.map((j) => (j.id === jarId ? { ...j, decor } : j)),
    });
    get().showToast(`${DECOR_CATALOG[decor].label} terpasang di Toples #${jar.slotIndex + 1}!`, 'success');
    persist(get());
    return true;
  },

  removeJarDecor: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.decor || jar.decor === 'none') return false;
    const oldDecor = jar.decor as 'anubias' | 'rasamala' | 'lava_rock';
    playBubblePop();
    set({
      inventory: {
        ...state.inventory,
        [oldDecor]: (state.inventory[oldDecor] ?? 0) + 1,
      },
      jars: state.jars.map((j) => (j.id === jarId ? { ...j, decor: 'none' as JarDecorType } : j)),
    });
    get().showToast(`${DECOR_CATALOG[oldDecor].label} dilepas ke Tas.`, 'info');
    persist(get());
    return true;
  },

  setRackTheme: (theme) => {
    const state = get();
    const meta = RACK_THEMES.find((t) => t.id === theme);
    if (!meta) return false;
    if (state.collectionLog.length < meta.requiredCodex) {
      get().showToast(`Butuh ${meta.requiredCodex} koleksi unik untuk membuka tema ini.`, 'warn');
      return false;
    }
    playBubblePop();
    set({ rackTheme: theme });
    get().showToast(`Tema rak diganti ke ${meta.label}!`, 'success');
    persist(get());
    return true;
  },

  submitContestFish: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.fish || jar.fish.stage !== 'adult' || jar.fish.isEggPending) {
      get().showToast('Pilih ikan dewasa di toples untuk ikut kontes.', 'warn');
      return null;
    }
    const now = Date.now();
    const weekKey = getCurrentWeekKey();
    const { score, tier } = computeContestScore(jar, jar.fish, now);
    const isFirstThisWeek = state.contestSubmission?.weekKey !== weekKey;
    const rewardPearls = isFirstThisWeek
      ? tier === 'Grand Champion'
        ? 10
        : tier === 'Gold'
        ? 6
        : tier === 'Silver'
        ? 4
        : 2
      : 0;
    const addTrophy = isFirstThisWeek && score >= 110 ? 1 : 0;

    const submission: ContestSubmission = {
      weekKey,
      fishName: jar.fish.name,
      rarity: jar.fish.rarity,
      tail: jar.fish.tail,
      pattern: jar.fish.pattern,
      mutation: jar.fish.mutation,
      score,
      tier,
    };

    playUpgradeChime();
    set({
      pearls: state.pearls + rewardPearls,
      trophies: (state.trophies ?? 0) + addTrophy,
      contestSubmission: submission,
    });

    if (state.session?.mode === 'supabase') {
      submitContestEntryCloud({
        weekKey,
        userId: state.session.id,
        username: state.session.username,
        fish: jar.fish,
        score,
      });
    }

    get().showToast(
      isFirstThisWeek
        ? `Skor Kontes: ${score} (${tier})! +${rewardPearls} Mutiara${addTrophy ? ' & +1 Piala!' : '!'}`
        : `Skor Kontes diperbarui: ${score} (${tier})!`,
      'success'
    );
    persist(get());
    return submission;
  },

  receiveLiveMarketFish: (fish, pricePearls) => {
    const state = get();
    if (state.pearls < pricePearls) {
      get().showToast('Mutiara tidak cukup.', 'warn');
      return false;
    }
    const boughtFish: Fish = { ...fish, id: uid('fish'), isListed: false };
    const key = getCollectionKey(boughtFish);
    const emptyJar = state.jars.find((j) => !j.fish);
    playUpgradeChime();
    set({
      pearls: state.pearls - pricePearls,
      collectionLog: state.collectionLog.includes(key)
        ? state.collectionLog
        : [...state.collectionLog, key],
      jars: emptyJar
        ? state.jars.map((j) =>
            j.id === emptyJar.id ? { ...j, fish: boughtFish, water: 100, hunger: 100, bubbleBank: 0 } : j
          )
        : state.jars,
      storedFish: emptyJar ? state.storedFish : [boughtFish, ...state.storedFish],
    });
    get().showToast(
      emptyJar
        ? `Berhasil beli ${boughtFish.name} dari Pasar Live! Masuk Toples #${emptyJar.slotIndex + 1}.`
        : `Berhasil beli ${boughtFish.name} dari Pasar Live! Disimpan ke Tas.`,
      'success'
    );
    persist(get());
    return true;
  },

  claimMarketPayoutPearls: (netPearls, count, taxPearls) => {
    if (netPearls <= 0 || count <= 0) return;
    const state = get();
    playCoinHarvest();
    set({ pearls: state.pearls + netPearls });
    get().showToast(
      `${count} ikan laku di Pasar Live! +${formatCompactId(netPearls)} Mutiara (pajak ${taxPearls} hangus).`,
      'success'
    );
    persist(get());
  },

  removeJarFishForLiveListing: (jarId) => {
    const state = get();
    const jar = state.jars.find((j) => j.id === jarId);
    if (!jar?.fish || jar.fish.isListed || jar.fish.locked) return null;
    const fish = jar.fish;
    const bank = Math.floor(jar.bubbleBank);
    set({
      coins: state.coins + bank,
      jars: state.jars.map((j) =>
        j.id === jarId ? { ...j, fish: null, bubbleBank: 0, ketapangUntil: 0, flareUntil: 0 } : j
      ),
    });
    persist(get());
    return fish;
  },

  returnFishToStorage: (fish) => {
    const state = get();
    set({
      storedFish: [{ ...fish, isListed: false }, ...state.storedFish],
    });
    persist(get());
  },

  upgradeShopLevel: () => {
    const state = get();
    const cur = state.shopLevel ?? 1;
    if (cur >= 3) return false;
    const nextLvl = (cur + 1) as ShopLevel;
    const def = SHOP_LEVELS[nextLvl];
    if (state.unlockedSlots < def.minSlots) {
      get().showToast(`Buka minimal ${def.minSlots} slot toples dulu untuk naik ke ${def.name}.`, 'warn');
      return false;
    }
    if (state.coins < def.costCoins || state.pearls < def.costPearls) {
      get().showToast('Koin atau Mutiara belum cukup untuk upgrade level toko.', 'warn');
      return false;
    }
    playUpgradeChime();
    set({
      coins: state.coins - def.costCoins,
      pearls: state.pearls - def.costPearls,
      shopLevel: nextLvl,
    });
    get().showToast(
      `Selamat! Toko naik kelas jadi ${def.name} (+${Math.round((def.incomeBonusMult - 1) * 100)}% Koin/s permanen)!`,
      'success'
    );
    persist(get());
    return true;
  },

  hireAssistant: (service) => {
    const state = get();
    const def = ASSISTANT_SERVICES[service];
    if (state.coins < def.costCoins) {
      get().showToast('Koin tidak cukup untuk menyewa jasa Kang Ujang.', 'warn');
      return false;
    }
    const now = Date.now();
    const cur = state.assistant ?? { autoHarvestUntil: 0, autoWaterUntil: 0 };
    const nextAssistant: AssistantState = {
      ...cur,
      autoHarvestUntil:
        service === 'autoHarvest'
          ? Math.max(now, cur.autoHarvestUntil) + def.durationMs
          : cur.autoHarvestUntil,
      autoWaterUntil:
        service === 'autoWater'
          ? Math.max(now, cur.autoWaterUntil) + def.durationMs
          : cur.autoWaterUntil,
    };
    playUpgradeChime();
    set({
      coins: state.coins - def.costCoins,
      assistant: nextAssistant,
    });
    get().showToast(`Kang Ujang aktif: ${def.label} (+30 menit)!`, 'success');
    persist(get());
    return true;
  },

  claimAchievement: (achievementId) => {
    const state = get();
    const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
    if (!def) return false;
    const prog = getAchievementProgress(state, achievementId);
    if (!prog.unlocked || prog.claimed) return false;
    playUpgradeChime();
    const nextClaimed = [...(state.claimedAchievements ?? []), achievementId];
    set({
      coins: state.coins + def.rewardCoins,
      pearls: state.pearls + def.rewardPearls,
      claimedAchievements: nextClaimed,
      equippedTitle: state.equippedTitle ?? def.badgeTitle,
    });
    get().showToast(
      `Achievement '${def.title}' diklaim! +${def.rewardCoins} Koin, +${def.rewardPearls} Mutiara & Title '${def.badgeTitle}'!`,
      'success'
    );
    persist(get());
    return true;
  },

  equipTitle: (title) => {
    playBubblePop();
    set({ equippedTitle: title });
    get().showToast(title ? `Title '${title}' dipasang!` : 'Title dilepas.', 'info');
    persist(get());
  },

  recordSocialVisit: (targetUserId, targetUsername) => {
    const state = get();
    const today = getTodayDateKey();
    const visited = state.visitedTodayDate === today ? (state.visitedTodayIds ?? []) : [];
    if (visited.includes(targetUserId)) {
      get().showToast(`Kamu sudah memberi like & pakan ke ${targetUsername} hari ini.`, 'info');
      return false;
    }
    playUpgradeChime();
    set({
      coins: state.coins + 75,
      pearls: state.pearls + 1,
      visitedTodayDate: today,
      visitedTodayIds: [...visited, targetUserId],
    });
    get().showToast(
      `Like & tabur pakan di toko ${targetUsername}! +75 Koin & +1 Mutiara.`,
      'success'
    );
    persist(get());
    return true;
  },

  adminPatchState: (patch) => {
    const state = get();
    const now = Date.now();
    let nextJars = state.jars;
    let nextSlots = state.unlockedSlots;
    if (typeof patch.unlockedSlots === 'number') {
      const clamped = Math.max(2, Math.min(MAX_SLOTS, Math.round(patch.unlockedSlots)));
      nextSlots = clamped;
      if (clamped > state.jars.length) {
        const added: Jar[] = [];
        for (let i = state.jars.length; i < clamped; i++) {
          added.push({
            id: `jar-${i}`,
            slotIndex: i,
            fish: null,
            water: 100,
            hunger: 100,
            ketapangUntil: 0,
            flareUntil: 0,
            growthBoostUntil: 0,
            bubbleBank: 0,
            lastTickAt: now,
          });
        }
        nextJars = [...state.jars, ...added];
      } else if (clamped < state.jars.length) {
        nextJars = state.jars.slice(0, clamped);
      }
    }

    set({
      coins: typeof patch.coins === 'number' ? Math.max(0, Math.floor(patch.coins)) : state.coins,
      pearls: typeof patch.pearls === 'number' ? Math.max(0, Math.floor(patch.pearls)) : state.pearls,
      trophies: typeof patch.trophies === 'number' ? Math.max(0, Math.floor(patch.trophies)) : state.trophies,
      shopLevel: patch.shopLevel ?? state.shopLevel,
      eggPityCounter:
        typeof patch.eggPityCounter === 'number'
          ? Math.max(0, Math.min(EGG_PITY_THRESHOLD - 1, Math.floor(patch.eggPityCounter)))
          : state.eggPityCounter,
      loginStreak:
        typeof patch.loginStreak === 'number'
          ? Math.max(0, Math.min(7, Math.floor(patch.loginStreak)))
          : state.loginStreak,
      rackTheme: patch.rackTheme ?? state.rackTheme,
      unlockedSlots: nextSlots,
      jars: nextJars,
      assistant: patch.assistant ?? state.assistant,
    });
    persist(get());
  },

  adminForceRestock: (target) => {
    const now = Date.now();
    const update: Partial<GameStore> = {};
    if (target === 'fish' || target === 'both') {
      update.shopStock = generateShopStock();
      update.shopRestockAt = now + SHOP_RESTOCK_MS;
    }
    if (target === 'equip' || target === 'both') {
      update.equipStockRemaining = createFreshEquipStock();
      update.equipRestockAt = now + EQUIP_RESTOCK_MS;
    }
    set(update);
    get().showToast(
      target === 'both'
        ? 'Stok Toko Ikan & Toko Alat berhasil di-restok penuh!'
        : target === 'fish'
          ? 'Stok Toko Telur & Ikan di-restok penuh!'
          : 'Stok Toko Alat & Dekor di-restok penuh!',
      'success'
    );
    persist(get());
  },

  adminSpawnMiniEvent: (kind) => {
    const state = get();
    const now = Date.now();
    if (kind === 'golden_bubble') {
      const eligible = state.jars.filter(
        (j) => j.fish && !j.fish.isEggPending && !(j.fish.hatchesAt && j.fish.hatchesAt > now)
      );
      if (eligible.length === 0) {
        get().showToast('Tidak ada ikan aktif di rak untuk Gelembung Emas.', 'warn');
        return;
      }
      const picked = eligible[Math.floor(Math.random() * eligible.length)];
      const rate = getFishIncomePerSec(
        picked,
        picked.fish,
        state.tankUpgrades,
        state.collectionLog.length,
        now,
        state.activeWeather.type,
        state.globalEvent.eventActive ? state.globalEvent.eventIncomeMult : 1,
        state.shopLevel ?? 1
      );
      set({
        goldenBubble: {
          jarId: picked.id,
          expiresAt: now + 20_000,
          bonusCoins: Math.max(100, Math.round(rate * 60)),
          bonusPearl: true,
        },
      });
      get().showToast(`Gelembung Emas dimunculkan di Toples #${picked.slotIndex + 1}!`, 'success');
      return;
    }

    const colName = COLLECTOR_NAMES[Math.floor(Math.random() * COLLECTOR_NAMES.length)];
    if (kind === 'collector_egg') {
      set({
        travelingCollector: {
          id: uid('col'),
          name: colName,
          kind: 'offer_egg',
          expiresAt: now + 60_000,
          guaranteedRarity: 'epic',
          costCoins: 1800,
        },
      });
      get().showToast(`${colName} (Penjual Telur Epic) datang berkunjung!`, 'success');
      return;
    }

    const adultJars = state.jars.filter(
      (j) => j.fish && j.fish.stage === 'adult' && !j.fish.isListed && !j.fish.isEggPending
    );
    if (adultJars.length === 0) {
      get().showToast('Butuh minimal 1 ikan dewasa di rak untuk Kolektor Pembeli.', 'warn');
      return;
    }
    const targetJar = adultJars[0];
    const baseVal = getFishSellValue(targetJar.fish!);
    set({
      travelingCollector: {
        id: uid('col'),
        name: colName,
        kind: 'buy_fish',
        expiresAt: now + 60_000,
        targetJarId: targetJar.id,
        fishName: targetJar.fish!.name,
        offerCoins: Math.round(baseVal.coins * 1.6),
        offerPearls: Math.max(1, baseVal.pearls + 1),
      },
    });
    get().showToast(`${colName} menawar ${targetJar.fish!.name}!`, 'success');
  },

  adminResetDailyOrders: () => {
    const today = getTodayDateKey();
    set({
      dailyOrderDate: today,
      dailyOrders: generateDailyOrders(today),
      lastCheckInDate: '',
      visitedTodayIds: [],
    });
    get().showToast('Daily Order, Daily Login & batas kunjungan direset!', 'success');
    persist(get());
  },

  resetGame: () => {
    const fresh = createInitialData();
    set({ ...fresh, selectedJarId: null, offlineSummary: null, goldenBubble: null, travelingCollector: null });
    saveLocalSave(fresh);
    get().showToast('Permainan direset ke awal.', 'info');
  },
}));
