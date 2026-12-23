/**
 * Format angka mata uang ringkas dalam Bahasa Indonesia (rb, jt, M, T, Ku)
 * agar nominal besar (ratusan ribu hingga jutaan/miliaran) tetap rapi di HUD & kartu.
 */
export function formatCompactId(value: number, forceCompactFrom1k = false): string {
  const neg = value < 0 ? '-' : '';
  const abs = Math.abs(Number.isFinite(value) ? value : 0);

  if (abs < 1000 || (!forceCompactFrom1k && abs < 10_000)) {
    return `${neg}${Math.floor(abs).toLocaleString('id-ID')}`;
  }

  const units: { threshold: number; suffix: string }[] = [
    { threshold: 1e15, suffix: 'Ku' },
    { threshold: 1e12, suffix: 'T' },
    { threshold: 1e9, suffix: 'M' },
    { threshold: 1e6, suffix: 'jt' },
    { threshold: 1e3, suffix: 'rb' },
  ];

  for (const u of units) {
    if (abs >= u.threshold) {
      const scaled = abs / u.threshold;
      const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
      const formatted = scaled
        .toFixed(decimals)
        .replace(/\.?0+$/, '')
        .replace('.', ',');
      return `${neg}${formatted} ${u.suffix}`;
    }
  }

  return `${neg}${Math.floor(abs).toLocaleString('id-ID')}`;
}

/** Format laju pendapatan per detik (mis. 12,5 atau 1,4 rb) */
export function formatRateId(rate: number): string {
  const safe = Number.isFinite(rate) ? Math.max(0, rate) : 0;
  if (safe < 1000) {
    return safe.toFixed(1).replace('.', ',');
  }
  return formatCompactId(safe, true);
}
