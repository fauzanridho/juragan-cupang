// Cozy Web Audio API SFX Engine (tanpa file audio eksternal)
const MUTE_KEY = 'juragan-cupang-muted';
const VOL_KEY = 'juragan-cupang-volume';

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;

let muted = (() => {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
})();

let volume = (() => {
  try {
    const raw = localStorage.getItem(VOL_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (!Number.isNaN(parsed)) return Math.max(0, Math.min(1, parsed));
    }
  } catch {
    // Ignore
  }
  return 0.75;
})();

function getOutput(): { ctx: AudioContext; out: GainNode } | null {
  if (muted || volume <= 0.001) return null;
  if (!audioCtx && typeof window !== 'undefined') {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = volume;
      masterGain.connect(audioCtx.destination);
    }
  }
  if (!audioCtx || !masterGain) return null;
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  masterGain.gain.value = volume;
  return { ctx: audioCtx, out: masterGain };
}

export function isSoundMuted(): boolean {
  return muted;
}

export function toggleSoundMute(): boolean {
  muted = !muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore
  }
  return muted;
}

export function setSoundMuted(next: boolean): boolean {
  muted = next;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore
  }
  return muted;
}

export function getSoundVolume(): number {
  return volume;
}

export function setSoundVolume(next: number): number {
  volume = Math.max(0, Math.min(1, next));
  if (masterGain) masterGain.gain.value = volume;
  try {
    localStorage.setItem(VOL_KEY, String(volume));
  } catch {
    // Ignore
  }
  return volume;
}

export function playBubblePop(): void {
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(760, now + 0.085);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playCoinHarvest(): void {
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  const now = ctx.currentTime;

  const notes = [880, 1174.66];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.065);

    gain.gain.setValueAtTime(0.001, now + i * 0.065);
    gain.gain.linearRampToValueAtTime(0.13, now + i * 0.065 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.24);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now + i * 0.065);
    osc.stop(now + i * 0.065 + 0.26);
  });
}

export function playWaterSplash(): void {
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  const now = ctx.currentTime;

  const bufferSize = Math.floor(ctx.sampleRate * 0.32);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(900, now);
  filter.frequency.exponentialRampToValueAtTime(420, now + 0.3);
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  noise.start(now);
}

export function playFeedPlop(): void {
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  const now = ctx.currentTime;

  [0, 0.09, 0.17].forEach((delay, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 260 + idx * 45;
    osc.frequency.setValueAtTime(base, now + delay);
    osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + delay + 0.05);

    gain.gain.setValueAtTime(0.001, now + delay);
    gain.gain.linearRampToValueAtTime(0.11, now + delay + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.08);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now + delay);
    osc.stop(now + delay + 0.09);
  });
}

export function playUpgradeChime(): void {
  const audio = getOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  const now = ctx.currentTime;

  [523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.07);

    gain.gain.setValueAtTime(0.001, now + i * 0.07);
    gain.gain.linearRampToValueAtTime(0.12, now + i * 0.07 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.35);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now + i * 0.07);
    osc.stop(now + i * 0.07 + 0.36);
  });
}
