export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'mythic';
export type Stage = 'fry' | 'juvenile' | 'adult';
export type TailType = 'plakat' | 'halfmoon' | 'crowntail' | 'rosetail';
export type PatternType = 'solid' | 'koi' | 'marble' | 'galaxy';
export type MutationType = 'normal' | 'iridescent' | 'albino' | 'biolum';
export type WeatherType = 'sunny' | 'rain' | 'full_moon' | 'golden_hour';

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
}

export interface ShopStockItem {
  id: string;
  kind: 'egg' | 'fish';
  label: string;
  costCoins: number;
  fishPreview?: Omit<Fish, 'id' | 'createdAt' | 'breedCount' | 'inMuseum' | 'isListed'>;
  sold: boolean;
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
  lastSavedAt: number;
}
