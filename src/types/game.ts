export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic';
export type Stage = 'fry' | 'juvenile' | 'adult';
export type TailType = 'plakat' | 'halfmoon' | 'crowntail' | 'rosetail' | 'dumbo';
export type PatternType = 'solid' | 'koi' | 'marble' | 'galaxy' | 'avatar';
export type MutationType = 'normal' | 'iridescent' | 'albino' | 'biolum';
export type WeatherType = 'sunny' | 'rain' | 'full_moon' | 'golden_hour';
export type JarDecorType = 'none' | 'anubias' | 'rasamala' | 'lava_rock';
export type RackThemeId = 'teak' | 'bamboo' | 'aquascape' | 'sultan';
export type ShopLevel = 1 | 2 | 3;
export type LimitedEquipKey = 'jentik' | 'ketapang' | 'filter' | 'ledLight' | 'anubias' | 'rasamala' | 'lava_rock';

export interface ActiveWeather {
  type: WeatherType;
  endsAt: number;
  startedBy?: 'auto' | 'admin';
}

export interface EventShopItem {
  id: string;
  label: string;
  costCoins: number;
  guaranteedRarity: Rarity;
  forcedMutation?: MutationType;
  active: boolean;
}

export interface GlobalEventConfig {
  weatherType: WeatherType;
  weatherEndsAt: number;
  weatherStartedBy: 'auto' | 'admin';
  eventActive: boolean;
  eventBanner: string;
  eventIncomeMult: number;
  eventShopItems: EventShopItem[];
}

export interface UserSession {
  id: string;
  email: string;
  username: string;
  role: 'player' | 'admin';
  mode: 'supabase' | 'local';
}

export interface Fish {
  id: string;
  name: string;
  rarity: Rarity;
  tail: TailType;
  pattern: PatternType;
  mutation: MutationType;
  primaryColor: string;
  accentColor: string;
  stage: Stage;
  growthProgress: number; // 0..100
  generation: number;
  breedCount: number; // max 3 (anti-banjir pasar)
  inMuseum: boolean; // legacy compat
  isListed: boolean;
  locked?: boolean; // kunci ikan favorit agar tidak sengaja terjual
  isEggPending?: boolean; // telur disimpan di Tas (timer menetas dijeda)
  hatchesAt?: number; // jika sedang mengeram di toples
  createdAt: number;
}

export interface Jar {
  id: string;
  slotIndex: number;
  fish: Fish | null;
  water: number; // 0..100
  hunger: number; // 0..100
  ketapangUntil: number; // Unix timestamp ms
  flareUntil: number; // Unix timestamp ms
  growthBoostUntil: number; // 2x growth dari jentik nyamuk
  hasFilter?: boolean; // Filter/Aerator terpasang khusus di toples ini
  hasLed?: boolean; // Lampu LED terpasang khusus di toples ini
  decor?: JarDecorType; // Dekorasi toples (anubias / rasamala / lava_rock)
  bubbleBank: number; // Koin belum dipanen
  lastTickAt: number;
}

export interface TankUpgrades {
  mirror: boolean; // Alat cermin reusable di Tas
  filter: boolean; // Legacy compat (dimigrasi ke inventory.filter)
  ledLight: boolean; // Legacy compat (dimigrasi ke inventory.ledLight)
}

export interface Inventory {
  pellet: number;
  jentik: number;
  ketapang: number;
  filter: number;
  ledLight: number;
  anubias: number;
  rasamala: number;
  lava_rock: number;
}

export interface ShopStockItem {
  id: string;
  kind: 'egg' | 'fish';
  eggVariant?: 'regular' | 'nusantara';
  label: string;
  costCoins: number;
  fishPreview?: Omit<Fish, 'id' | 'createdAt' | 'breedCount' | 'inMuseum' | 'isListed'>;
  maxStock?: number;
  remainingStock?: number;
  sold: boolean;
}

export interface AssistantState {
  autoHarvestUntil: number;
  autoWaterUntil: number;
}

export interface PlayerShowcase {
  id: string;
  username: string;
  title?: string | null;
  shop_level: number;
  likes_count: number;
  trophies: number;
  collection_count: number;
  unlocked_slots: number;
  rack_theme: RackThemeId;
  jars: Jar[];
}

export interface MarketListing {
  id: string;
  sellerName: string;
  fish: Fish;
  pricePearls: number;
  status: 'active' | 'sold' | 'cancelled';
  createdAt: number;
  isOwnListing?: boolean;
}

export interface LiveMarketListing {
  id: string;
  seller_id: string;
  seller_name: string;
  fish_json: Fish;
  price_pearls: number;
  status: 'active' | 'sold' | 'cancelled';
  created_at: string;
}

export interface MuseumEntry {
  key: string; // rarity:tail:pattern
  fishName: string;
  rarity: Rarity;
  tail: TailType;
  pattern: PatternType;
  mutation: MutationType;
  primaryColor: string;
  accentColor: string;
  donatedAt: number;
}

export type DailyOrderType = 'harvest' | 'feed' | 'water' | 'breed' | 'buy_egg';

export interface DailyOrder {
  id: string;
  customerName: string;
  title: string;
  type: DailyOrderType;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardPearls: number;
  claimed: boolean;
}

export interface ContestSubmission {
  weekKey: string;
  fishName: string;
  rarity: Rarity;
  tail: TailType;
  pattern: PatternType;
  mutation: MutationType;
  score: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Grand Champion';
}

export interface ContestEntryRow {
  week_key: string;
  user_id: string;
  username: string;
  fish_name: string;
  rarity: Rarity;
  tail: TailType;
  pattern: PatternType;
  mutation: MutationType;
  score: number;
  updated_at: string;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  title?: string | null;
  shop_level?: number;
  likes_count?: number;
  coins: number;
  pearls: number;
  unlocked_slots: number;
  collection_count: number;
  trophies: number;
}

export interface GoldenBubbleEvent {
  jarId: string;
  expiresAt: number;
  bonusCoins: number;
  bonusPearl: boolean;
}

export interface TravelingCollectorEvent {
  id: string;
  name: string;
  kind: 'offer_egg' | 'buy_fish';
  expiresAt: number;
  costCoins?: number;
  guaranteedRarity?: Rarity;
  targetJarId?: string;
  fishName?: string;
  offerCoins?: number;
  offerPearls?: number;
}

export interface GameStateData {
  coins: number;
  pearls: number;
  unlockedSlots: number;
  rerollCountThisHour: number;
  rerollResetAt: number;
  shopRestockAt: number;
  shopStock: ShopStockItem[];
  tankUpgrades: TankUpgrades;
  inventory: Inventory;
  storedFish: Fish[]; // Tas penyimpanan ikan (Grow a Garden style)
  jars: Jar[];
  collectionLog: string[]; // Buku Koleksi (otomatis terisi tanpa mengorbankan ikan)
  museum: MuseumEntry[]; // Legacy compat untuk save lama
  marketListings: MarketListing[];
  activeWeather: ActiveWeather;
  tutorialCompleted?: boolean;
  dailyOrderDate?: string;
  dailyOrders?: DailyOrder[];
  loginStreak?: number;
  lastCheckInDate?: string;
  rackTheme?: RackThemeId;
  trophies?: number;
  contestSubmission?: ContestSubmission | null;
  eggPityCounter?: number;
  equipRestockAt?: number;
  equipStockRemaining?: Partial<Record<LimitedEquipKey, number>>;
  shopLevel?: ShopLevel;
  assistant?: AssistantState;
  claimedAchievements?: string[];
  equippedTitle?: string | null;
  totalHarvestedCoins?: number;
  totalBredCount?: number;
  visitedTodayDate?: string;
  visitedTodayIds?: string[];
  lastSavedAt: number;
}
