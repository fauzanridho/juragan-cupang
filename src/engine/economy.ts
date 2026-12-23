import {
  BASE_PEARL_VALUE,
  BASE_RATE,
  BUBBLE_CAP_SECONDS,
  MUTATION_MULT,
  PRICE_BAND_MAX,
  PRICE_BAND_MIN,
  SELL_VALUE_COINS,
  SHOP_LEVELS,
  STAGE_MULT,
  WEATHER_CATALOG,
} from '../data/catalog';
import { Fish, Jar, ShopLevel, TankUpgrades, WeatherType } from '../types/game';

export function getCollectionBonusMult(collectionCount: number): number {
  return 1 + collectionCount * 0.03; // +3% pasif per varian unik di Buku Koleksi
}

export function getMuseumBonusMult(museumCount: number): number {
  return getCollectionBonusMult(museumCount);
}

export function getFishIncomePerSec(
  jar: Jar,
  fish: Fish | null,
  _upgrades: TankUpgrades,
  collectionCount: number,
  now = Date.now(),
  weather: WeatherType = 'sunny',
  eventMult = 1,
  shopLevel: ShopLevel = 1
): number {
  if (!fish || fish.inMuseum || fish.isListed || fish.isEggPending) return 0;
  if (fish.hatchesAt && fish.hatchesAt > now) return 0;

  const base = BASE_RATE[fish.rarity];
  const stage = STAGE_MULT[fish.stage];
  const mutation = MUTATION_MULT[fish.mutation];

  const isKetapang = now < jar.ketapangUntil;
  const isFlaring = now < jar.flareUntil;

  let condition = 1.0;
  if (jar.water < 35 || jar.hunger < 25) {
    condition = 0.4;
  } else if (isKetapang) {
    condition = 1.5;
  }

  const flareBonus = isFlaring ? 1.5 : 1.0;
  const ledBonus = jar.hasLed ? 1.25 : 1.0;
  const decorIncomeBonus =
    jar.decor === 'rasamala' ? 1.12 : jar.decor === 'lava_rock' ? 1.06 : 1.0;
  const collectionBonus = getCollectionBonusMult(collectionCount);
  const weatherBonus = WEATHER_CATALOG[weather]?.incomeMult ?? 1.0;
  const globalEventBonus = Math.max(1, eventMult);
  const shopLevelBonus = SHOP_LEVELS[shopLevel]?.incomeBonusMult ?? 1.0;

  return (
    base *
    stage *
    mutation *
    condition *
    flareBonus *
    ledBonus *
    decorIncomeBonus *
    collectionBonus *
    weatherBonus *
    globalEventBonus *
    shopLevelBonus
  );
}

export function getJarBubbleCap(
  jar: Jar,
  fish: Fish | null,
  upgrades: TankUpgrades,
  collectionCount: number,
  now = Date.now(),
  weather: WeatherType = 'sunny',
  eventMult = 1,
  shopLevel: ShopLevel = 1
): number {
  const rate = getFishIncomePerSec(jar, fish, upgrades, collectionCount, now, weather, eventMult, shopLevel);
  const capMult = jar.decor === 'lava_rock' ? 1.15 : 1.0;
  return Math.max(40, Math.round(rate * BUBBLE_CAP_SECONDS * capMult));
}

export function getFishSellValue(fish: Fish): { coins: number; pearls: number } {
  const baseCoins = SELL_VALUE_COINS[fish.rarity];
  const stageFactor = fish.stage === 'adult' ? 1.0 : fish.stage === 'juvenile' ? 0.5 : 0.2;
  const mutFactor = MUTATION_MULT[fish.mutation];
  const coins = Math.round(baseCoins * stageFactor * mutFactor);

  let pearls = 0;
  if (fish.stage === 'adult') {
    if (fish.rarity === 'rare') pearls = 2;
    else if (fish.rarity === 'epic') pearls = 6;
    else if (fish.rarity === 'mythic') pearls = 18;

    if (fish.mutation === 'biolum') pearls += 4;
    else if (fish.mutation === 'albino') pearls += 2;
  }

  return { coins, pearls };
}

export function getMarketPriceBand(fish: Fish): { min: number; fair: number; max: number } {
  const base = BASE_PEARL_VALUE[fish.rarity];
  const stage = fish.stage === 'adult' ? 1.0 : 0.6;
  const mut = MUTATION_MULT[fish.mutation];
  const fair = Math.max(2, Math.round(base * stage * mut));
  return {
    min: Math.max(1, Math.floor(fair * PRICE_BAND_MIN)),
    fair,
    max: Math.ceil(fair * PRICE_BAND_MAX),
  };
}
