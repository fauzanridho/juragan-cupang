import { ACHIEVEMENTS_CATALOG } from '../data/catalog';
import { GameStateData } from '../types/game';

export interface AchievementProgress {
  id: string;
  current: number;
  target: number;
  unlocked: boolean;
  claimed: boolean;
}

export function getAchievementProgress(
  state: Pick<
    GameStateData,
    | 'coins'
    | 'unlockedSlots'
    | 'collectionLog'
    | 'jars'
    | 'storedFish'
    | 'contestSubmission'
    | 'totalHarvestedCoins'
    | 'totalBredCount'
    | 'claimedAchievements'
  >,
  id: string
): AchievementProgress {
  const claimed = (state.claimedAchievements ?? []).includes(id);
  let current = 0;
  let target = 1;

  switch (id) {
    case 'harvest_1k':
      current = Math.floor(state.totalHarvestedCoins ?? 0);
      target = 1000;
      break;
    case 'codex_5':
      current = state.collectionLog.length;
      target = 5;
      break;
    case 'codex_12':
      current = state.collectionLog.length;
      target = 12;
      break;
    case 'breed_3':
      current = state.totalBredCount ?? 0;
      target = 3;
      break;
    case 'mutation_rare': {
      const allFish = [
        ...state.jars.map((j) => j.fish).filter(Boolean),
        ...state.storedFish,
      ];
      const hasRareMut = allFish.some(
        (f) => f && (f.mutation === 'albino' || f.mutation === 'biolum')
      );
      current = hasRareMut ? 1 : 0;
      target = 1;
      break;
    }
    case 'slots_6':
      current = state.unlockedSlots;
      target = 6;
      break;
    case 'contest_140':
      current = state.contestSubmission?.score ?? 0;
      target = 140;
      break;
    case 'sultan_10k':
      current = Math.floor(state.coins);
      target = 10000;
      break;
    default:
      break;
  }

  return {
    id,
    current: Math.min(current, target),
    target,
    unlocked: current >= target,
    claimed,
  };
}

export function countClaimableAchievements(
  state: Pick<
    GameStateData,
    | 'coins'
    | 'unlockedSlots'
    | 'collectionLog'
    | 'jars'
    | 'storedFish'
    | 'contestSubmission'
    | 'totalHarvestedCoins'
    | 'totalBredCount'
    | 'claimedAchievements'
  >
): number {
  return ACHIEVEMENTS_CATALOG.filter((a) => {
    const p = getAchievementProgress(state, a.id);
    return p.unlocked && !p.claimed;
  }).length;
}
