import { MutationType, PatternType, Rarity, Stage, TailType } from '../types/game';

export const MAX_SLOTS = 12;
export const MAX_BREED_COUNT = 3;
export const BUBBLE_CAP_SECONDS = 1800; // Maks 30 menit produksi pasif per toples
export const SHOP_RESTOCK_MS = 5 * 60 * 1000; // 5 menit
export const EGG_HATCH_MS = 30 * 1000; // 30 detik
export const KETAPANG_DURATION_MS = 5 * 60 * 1000; // 5 menit
export const FLARE_DURATION_MS = 2 * 60 * 1000; // 2 menit
export const JENTIK_BOOST_MS = 2 * 60 * 1000; // 2 menit
export const MARKET_TAX_RATE = 0.10; // Pajak 10% hangus
export const PRICE_BAND_MIN = 0.7;
export const PRICE_BAND_MAX = 2.5;

export const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'mythic'];

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Biasa',
  uncommon: 'Bagus',
  rare: 'Langka',
  epic: 'Epik',
  mythic: 'Mitos',
};

export const RARITY_COLORS: Record<Rarity, string> = {
  common: '#94a3b8',
  uncommon: '#22c55e',
  rare: '#3b82f6',
  epic: '#a855f7',
  mythic: '#f59e0b',
};

export const RARITY_BG: Record<Rarity, string> = {
  common: 'linear-gradient(145deg, #eef2f6 0%, #d8e0e8 100%)',
  uncommon: 'linear-gradient(145deg, #e4f8ea 0%, #b8ecc9 100%)',
  rare: 'linear-gradient(145deg, #e0efff 0%, #b4d4ff 100%)',
  epic: 'linear-gradient(145deg, #f3e8ff 0%, #dac0fa 100%)',
  mythic: 'linear-gradient(145deg, #fff6d6 0%, #fcd774 100%)',
};

export const RARITY_BORDER: Record<Rarity, string> = {
  common: '#64748b',
  uncommon: '#16a34a',
  rare: '#2563eb',
  epic: '#7e22ce',
  mythic: '#d97706',
};

export const BASE_RATE: Record<Rarity, number> = {
  common: 2,
  uncommon: 6,
  rare: 18,
  epic: 55,
  mythic: 180,
};

export const SELL_VALUE_COINS: Record<Rarity, number> = {
  common: 150,
  uncommon: 550,
  rare: 2000,
  epic: 7500,
  mythic: 30000,
};

export const BASE_PEARL_VALUE: Record<Rarity, number> = {
  common: 2,
  uncommon: 5,
  rare: 15,
  epic: 45,
  mythic: 140,
};

export const STAGE_MULT: Record<Stage, number> = {
  fry: 0.5,
  juvenile: 1.0,
  adult: 2.0,
};

export const STAGE_LABELS: Record<Stage, string> = {
  fry: 'Burayak',
  juvenile: 'Remaja',
  adult: 'Dewasa',
};

export const MUTATION_MULT: Record<MutationType, number> = {
  normal: 1.0,
  iridescent: 1.5,
  albino: 2.0,
  biolum: 3.0,
};

export const MUTATION_LABELS: Record<MutationType, string> = {
  normal: 'Normal',
  iridescent: 'Kilau Logam',
  albino: 'Platinum',
  biolum: 'Glow Biolum',
};

export const TAIL_LABELS: Record<TailType, string> = {
  plakat: 'Plakat',
  halfmoon: 'Halfmoon',
  crowntail: 'Crowntail',
  rosetail: 'Rosetail',
};

export const PATTERN_LABELS: Record<PatternType, string> = {
  solid: 'Solid',
  koi: 'Koi',
  marble: 'Marble',
  galaxy: 'Galaxy',
};

export const CARE_COSTS = {
  pellet: 10,
  jentik: 45,
  waterChange: 15,
  ketapang: 60,
  eggRegular: 150,
};

export const UPGRADE_COSTS = {
  mirror: 120,
  filter: 350,
  ledLight: 600,
};


export const WEATHER_DURATION_MS = 2 * 60 * 1000; // 2 menit per siklus cuaca

export const WEATHER_CATALOG: Record<
  'sunny' | 'rain' | 'full_moon' | 'golden_hour',
  {
    label: string;
    shortEffect: string;
    incomeMult: number;
    waterDecayMult: number;
    mutationBonus: number;
    bg: string;
    color: string;
  }
> = {
  sunny: {
    label: 'Cerah',
    shortEffect: 'Normal',
    incomeMult: 1.0,
    waterDecayMult: 1.0,
    mutationBonus: 0,
    bg: '#fef9c3',
    color: '#854d0e',
  },
  rain: {
    label: 'Hujan',
    shortEffect: 'Air awet • Mutasi+',
    incomeMult: 1.1,
    waterDecayMult: 0.0,
    mutationBonus: 15,
    bg: '#dbeafe',
    color: '#1e40af',
  },
  full_moon: {
    label: 'Purnama',
    shortEffect: '1.25x • Biolum+',
    incomeMult: 1.25,
    waterDecayMult: 0.8,
    mutationBonus: 22,
    bg: '#ede9fe',
    color: '#5b21b6',
  },
  golden_hour: {
    label: 'Panen Raya',
    shortEffect: '1.5x Koin',
    incomeMult: 1.5,
    waterDecayMult: 1.0,
    mutationBonus: 8,
    bg: '#ffedd5',
    color: '#9a3412',
  },
};

export function getNextSlotCost(unlockedSlots: number): number {
  const extra = Math.max(0, unlockedSlots - 2);
  return Math.round(200 * Math.pow(1.8, extra));
}

export function getRerollCost(rerollCountThisHour: number): number {
  return Math.round(80 * Math.pow(1.75, rerollCountThisHour));
}

export function getBreedCost(parentAGen: number, parentBGen: number): number {
  const maxGen = Math.max(parentAGen, parentBGen);
  return Math.round(120 * Math.pow(1.45, maxGen - 1));
}


export const DECOR_CATALOG: Record<
  'anubias' | 'rasamala' | 'lava_rock',
  {
    label: string;
    cost: number;
    shortEffect: string;
    waterDecayMult: number;
    incomeMult: number;
    capMult: number;
  }
> = {
  anubias: {
    label: 'Tanaman Anubias',
    cost: 420,
    shortEffect: 'Air awet +20%',
    waterDecayMult: 0.8,
    incomeMult: 1.0,
    capMult: 1.0,
  },
  rasamala: {
    label: 'Kayu Rasamala',
    cost: 550,
    shortEffect: '+12% Koin/dtk',
    waterDecayMult: 1.0,
    incomeMult: 1.12,
    capMult: 1.0,
  },
  lava_rock: {
    label: 'Batu Lava',
    cost: 480,
    shortEffect: '+15% Busa & +6% Koin',
    waterDecayMult: 1.0,
    incomeMult: 1.06,
    capMult: 1.15,
  },
};

export const RACK_THEMES: {
  id: 'teak' | 'bamboo' | 'aquascape' | 'sultan';
  label: string;
  desc: string;
  requiredCodex: number;
}[] = [
  { id: 'teak', label: 'Kayu Jati Klasik', desc: 'Rak papan jati hangat standar toko', requiredCodex: 0 },
  { id: 'bamboo', label: 'Rak Bambu Hijau', desc: 'Nuansa saung bambu alami yang adem', requiredCodex: 5 },
  { id: 'aquascape', label: 'Galeri Aquascape', desc: 'Bingkai batu gelap bergaya kontes', requiredCodex: 12 },
  { id: 'sultan', label: 'Etalase Sultan', desc: 'Kayu mahoni & aksen kuningan emas', requiredCodex: 22 },
];

export interface StreakRewardDef {
  day: number;
  label: string;
  coins: number;
  pearls: number;
  item?: 'pellet' | 'jentik' | 'ketapang' | 'filter' | 'ledLight' | 'epic_egg';
  itemQty?: number;
}

export const STREAK_REWARDS: StreakRewardDef[] = [
  { day: 1, label: '150 Koin + 2 Pelet', coins: 150, pearls: 0, item: 'pellet', itemQty: 2 },
  { day: 2, label: '250 Koin + 2 Jentik', coins: 250, pearls: 0, item: 'jentik', itemQty: 2 },
  { day: 3, label: '3 Mutiara + 2 Ketapang', coins: 0, pearls: 3, item: 'ketapang', itemQty: 2 },
  { day: 4, label: '500 Koin + 3 Jentik', coins: 500, pearls: 0, item: 'jentik', itemQty: 3 },
  { day: 5, label: '5 Mutiara + 1 Filter', coins: 0, pearls: 5, item: 'filter', itemQty: 1 },
  { day: 6, label: '900 Koin + 1 Lampu LED', coins: 900, pearls: 0, item: 'ledLight', itemQty: 1 },
  { day: 7, label: '8 Mutiara + Telur Epik!', coins: 0, pearls: 8, item: 'epic_egg', itemQty: 1 },
];

export interface ContestThemeDef {
  id: string;
  title: string;
  desc: string;
  bonusTail?: TailType;
  bonusPattern?: PatternType;
  bonusMutationOnly?: boolean;
}

export const CONTEST_THEMES: ContestThemeDef[] = [
  {
    id: 'halfmoon',
    title: 'Piala Kipas Halfmoon',
    desc: 'Bonus +30 poin untuk ekor Halfmoon atau Rosetail.',
    bonusTail: 'halfmoon',
  },
  {
    id: 'koi_marble',
    title: 'Kontes Corak Koi & Marble',
    desc: 'Bonus +30 poin untuk pola Koi atau Marble.',
    bonusPattern: 'koi',
  },
  {
    id: 'crowntail',
    title: 'Arena Serit Crowntail',
    desc: 'Bonus +30 poin untuk ekor Crowntail.',
    bonusTail: 'crowntail',
  },
  {
    id: 'mutasi',
    title: 'Gala Mutasi Langka',
    desc: 'Bonus +35 poin untuk ikan dengan mutasi non-normal.',
    bonusMutationOnly: true,
  },
];

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentWeekKey(): string {
  const d = new Date();
  const start = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - start.getTime()) / 86400000 + start.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function getCurrentContestTheme(): ContestThemeDef {
  const weekNum = Number(getCurrentWeekKey().split('-W')[1] || 1);
  return CONTEST_THEMES[weekNum % CONTEST_THEMES.length];
}
