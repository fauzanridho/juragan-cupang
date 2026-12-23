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
