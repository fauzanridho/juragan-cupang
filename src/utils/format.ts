/**
 * Format angka mata uang ringkas bergaya game (K, M, B, T, Q)
 * agar nominal besar tetap rapi di HUD, toko, dan kartu.
 */
export function formatCompactId(value: number, forceCompactFrom1k = false): string {
  const neg = value < 0 ? '-' : '';
  const abs = Math.abs(Number.isFinite(value) ? value : 0);

  if (abs < 1000 || (!forceCompactFrom1k && abs < 10_000)) {
    return `${neg}${Math.floor(abs).toLocaleString('en-US')}`;
  }

  const units: { threshold: number; suffix: string }[] = [
    { threshold: 1e15, suffix: 'Q' },
    { threshold: 1e12, suffix: 'T' },
    { threshold: 1e9, suffix: 'B' },
    { threshold: 1e6, suffix: 'M' },
    { threshold: 1e3, suffix: 'K' },
  ];

  for (const u of units) {
    if (abs >= u.threshold) {
      const scaled = abs / u.threshold;
      const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      const formatted = scaled.toFixed(decimals).replace(/\.?0+$/, '');
      return `${neg}${formatted}${u.suffix}`;
    }
  }

  return `${neg}${Math.floor(abs).toLocaleString('en-US')}`;
}

/** Format laju pendapatan per detik (mis. 12.5 atau 1.4K) */
export function formatRateId(rate: number): string {
  const safe = Number.isFinite(rate) ? Math.max(0, rate) : 0;
  if (safe < 1000) {
    return safe.toFixed(1);
  }
  return formatCompactId(safe, true);
}
