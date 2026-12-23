import React from 'react';
import { MutationType, PatternType, TailType } from '../types/game';

interface FishVisualSpec {
  name?: string;
  tail: TailType;
  pattern: PatternType;
  mutation: MutationType;
  primaryColor: string;
  accentColor?: string;
}

const COLOR_HUE_MAP: Record<string, number> = {
  '#d9381e': 0,
  '#ef4444': 6,
  '#f97316': 24,
  '#fbbf24': 42,
  '#f59e0b': 36,
  '#16a34a': 115,
  '#0f766e': 155,
  '#06b6d4': 180,
  '#0ea5e9': 195,
  '#0284c7': 205,
  '#2563eb': 220,
  '#4f46e5': 245,
  '#6d28d9': 265,
  '#8b5cf6': 275,
  '#ec4899': 320,
  '#e11d48': 340,
  '#f43f5e': 348,
  '#111827': 210,
  '#f8fafc': 0,
};

function getSpriteSrc(tail: TailType, pattern: PatternType): string {
  if (tail === 'dumbo') return '/assets/betta_halfmoon.png';
  if (pattern === 'avatar' || pattern === 'koi' || tail === 'plakat') return '/assets/betta_koi.png';
  if (tail === 'crowntail') return '/assets/betta_crowntail.png';
  if (tail === 'halfmoon' || tail === 'rosetail') return '/assets/betta_halfmoon.png';
  return '/assets/mascot_betta.png';
}

function getSpriteFilter(spec: FishVisualSpec): string | undefined {
  const hue = COLOR_HUE_MAP[spec.primaryColor.toLowerCase()] ?? 0;
  if (spec.mutation === 'biolum') {
    return `hue-rotate(${hue}deg) brightness(1.2) saturate(1.6) drop-shadow(0 0 6px ${spec.accentColor || '#38bdf8'})`;
  }
  if (spec.mutation === 'iridescent') {
    return `hue-rotate(${(hue + 28) % 360}deg) brightness(1.14) saturate(1.48) drop-shadow(0 0 5px #f472b6)`;
  }
  if (spec.mutation === 'albino') {
    return 'grayscale(0.94) brightness(1.46) contrast(0.92) sepia(0.18) drop-shadow(0 0 4px rgba(255,250,235,0.95))';
  }
  if (spec.pattern === 'avatar') {
    return `hue-rotate(${hue}deg) contrast(1.16) saturate(1.28) drop-shadow(0 0 3px rgba(251,191,36,0.55))`;
  }
  return hue !== 0 ? `hue-rotate(${hue}deg) saturate(1.06)` : undefined;
}

interface FishThumbProps {
  fish: FishVisualSpec;
  isEgg?: boolean;
  size?: number;
}

export const FishThumb: React.FC<FishThumbProps> = ({ fish, isEgg = false, size = 40 }) => {
  if (isEgg) {
    return (
      <img
        src="/assets/icon_egg.png"
        alt="Telur Cupang"
        className="fish-thumb-img"
        style={{ width: size, height: size }}
      />
    );
  }
  const mutClass = fish.mutation !== 'normal' ? ` mut-${fish.mutation}` : '';
  return (
    <img
      src={getSpriteSrc(fish.tail, fish.pattern)}
      alt={fish.name || 'Cupang'}
      className={`fish-thumb-img${mutClass}`}
      style={{
        width: size,
        height: size,
        filter: getSpriteFilter(fish),
      }}
    />
  );
};
