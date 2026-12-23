import {
  EGG_HATCH_MS,
  RARITY_ORDER,
} from '../data/catalog';
import {
  Fish,
  MutationType,
  PatternType,
  Rarity,
  Stage,
  TailType,
} from '../types/game';

const FISH_NAMES = [
  'Bintang', 'Senja', 'Bara', 'Koi', 'Arjuna', 'Nemo', 'Cakra', 'Surya',
  'Laras', 'Mutiara', 'Pelangi', 'Angkasa', 'Lazuardi', 'Purnama', 'Gema',
  'Tinta', 'Rinjani', 'Kencana', 'Samudra', 'Garuda', 'Safir', 'Delima',
];

const PALETTES: Record<Rarity, { primary: string[]; accent: string[] }> = {
  common: {
    primary: ['#d9381e', '#2563eb', '#0f766e', '#6d28d9'],
    accent: ['#1e293b', '#f8fafc', '#fca5a5'],
  },
  uncommon: {
    primary: ['#ef4444', '#0284c7', '#16a34a', '#e11d48'],
    accent: ['#fde047', '#0f172a', '#e0f2fe'],
  },
  rare: {
    primary: ['#f97316', '#06b6d4', '#f43f5e', '#4f46e5'],
    accent: ['#fef08a', '#111827', '#ffffff'],
  },
  epic: {
    primary: ['#ec4899', '#8b5cf6', '#f59e0b', '#0ea5e9'],
    accent: ['#1e1b4b', '#38bdf8', '#fde68a'],
  },
  mythic: {
    primary: ['#111827', '#f8fafc', '#fbbf24', '#06b6d4'],
    accent: ['#38bdf8', '#f43f5e', '#a855f7'],
  },
};

const TAILS_BY_RARITY: Record<Rarity, TailType[]> = {
  common: ['plakat'],
  uncommon: ['plakat', 'halfmoon', 'crowntail'],
  rare: ['plakat', 'halfmoon', 'crowntail', 'dumbo'],
  epic: ['halfmoon', 'crowntail', 'rosetail', 'dumbo'],
  mythic: ['halfmoon', 'rosetail', 'dumbo'],
};

const PATTERNS_BY_RARITY: Record<Rarity, PatternType[]> = {
  common: ['solid'],
  uncommon: ['solid', 'marble'],
  rare: ['koi', 'marble', 'avatar'],
  epic: ['koi', 'galaxy', 'avatar'],
  mythic: ['galaxy', 'koi', 'avatar'],
};

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function rollRarity(): Rarity {
  const r = Math.random() * 100;
  if (r < 60) return 'common';
  if (r < 85) return 'uncommon';
  if (r < 95) return 'rare';
  if (r < 99) return 'epic';
  return 'mythic';
}

export function rollMutation(bonusChance = 0): MutationType {
  const r = Math.random() * 100;
  if (r < 2 + bonusChance * 0.4) return 'biolum';
  if (r < 6 + bonusChance * 0.7) return 'albino';
  if (r < 18 + bonusChance) return 'iridescent';
  return 'normal';
}

export function createFish(opts?: {
  rarity?: Rarity;
  stage?: Stage;
  isEgg?: boolean;
  isEggPending?: boolean;
  mutationBonus?: number;
  generation?: number;
  name?: string;
  variant?: 'regular' | 'nusantara';
  guaranteedPity?: boolean;
}): Fish {
  let rarity: Rarity = opts?.rarity ?? rollRarity();
  if (opts?.guaranteedPity && (rarity === 'common' || rarity === 'uncommon' || rarity === 'rare')) {
    rarity = Math.random() < 0.25 ? 'mythic' : 'epic';
  } else if (opts?.variant === 'nusantara' && (rarity === 'common' || rarity === 'uncommon')) {
    rarity = Math.random() < 0.3 ? 'epic' : 'rare';
  }
  const palette = PALETTES[rarity];
  const stage: Stage = opts?.isEgg || opts?.isEggPending ? 'fry' : opts?.stage ?? 'juvenile';
  let mutation = rollMutation(
    (opts?.isEgg || opts?.isEggPending ? 5 : 0) +
      (opts?.variant === 'nusantara' ? 14 : 0) +
      (opts?.mutationBonus ?? 0)
  );
  if (opts?.guaranteedPity && mutation === 'normal') {
    mutation = pick(['iridescent', 'albino', 'biolum']);
  }
  const tail: TailType =
    opts?.variant === 'nusantara' && Math.random() < 0.55
      ? 'dumbo'
      : pick(TAILS_BY_RARITY[rarity]);
  const pattern: PatternType =
    opts?.variant === 'nusantara' && Math.random() < 0.55
      ? 'avatar'
      : pick(PATTERNS_BY_RARITY[rarity]);
  const now = Date.now();

  return {
    id: uid('fish'),
    name: opts?.name ?? pick(FISH_NAMES),
    rarity,
    tail,
    pattern,
    mutation,
    primaryColor: mutation === 'albino' ? '#f8fafc' : pick(palette.primary),
    accentColor: mutation === 'albino' ? '#fb7185' : pick(palette.accent),
    stage,
    growthProgress: stage === 'adult' ? 100 : stage === 'juvenile' ? 50 : 5,
    generation: opts?.generation ?? 1,
    breedCount: 0,
    inMuseum: false,
    isListed: false,
    isEggPending: opts?.isEggPending ?? false,
    hatchesAt: opts?.isEgg && !opts?.isEggPending ? now + EGG_HATCH_MS : undefined,
    createdAt: now,
  };
}

export function breedFish(parentA: Fish, parentB: Fish, weatherMutationBonus = 0): Fish {
  const idxA = RARITY_ORDER.indexOf(parentA.rarity);
  const idxB = RARITY_ORDER.indexOf(parentB.rarity);
  let childIdx = Math.round((idxA + idxB) / 2);

  // Peluang mutasi naik 1 tier rarity
  const upgradeRoll = Math.random();
  if (upgradeRoll < 0.22 && childIdx < RARITY_ORDER.length - 1) {
    childIdx += 1;
  } else if (upgradeRoll > 0.9 && childIdx > 0) {
    childIdx -= 1;
  }

  const rarity = RARITY_ORDER[childIdx];
  const tail = Math.random() < 0.5 ? parentA.tail : parentB.tail;
  const pattern = Math.random() < 0.5 ? parentA.pattern : parentB.pattern;
  const primaryColor = Math.random() < 0.5 ? parentA.primaryColor : parentB.primaryColor;
  const accentColor = Math.random() < 0.5 ? parentA.accentColor : parentB.accentColor;

  let mutation: MutationType = 'normal';
  if (parentA.mutation !== 'normal' && Math.random() < 0.35) mutation = parentA.mutation;
  else if (parentB.mutation !== 'normal' && Math.random() < 0.35) mutation = parentB.mutation;
  else mutation = rollMutation(10 + weatherMutationBonus);

  return {
    id: uid('fish'),
    name: `${pick(FISH_NAMES)} Jr`,
    rarity,
    tail,
    pattern,
    mutation,
    primaryColor: mutation === 'albino' ? '#f8fafc' : primaryColor,
    accentColor,
    stage: 'fry',
    growthProgress: 0,
    generation: Math.max(parentA.generation, parentB.generation) + 1,
    breedCount: 0,
    inMuseum: false,
    isListed: false,
    createdAt: Date.now(),
  };
}

export function getCollectionKey(fish: Pick<Fish, 'rarity' | 'tail' | 'pattern'>): string {
  return `${fish.rarity}:${fish.tail}:${fish.pattern}`;
}
