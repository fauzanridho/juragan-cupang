import { Fish, Jar, TankUpgrades, WeatherType } from '../types/game';

interface SwimState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  targetX: number;
  targetY: number;
  phase: number;
  lastPick: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

interface FallingPellet {
  x: number;
  y: number;
  vy: number;
  life: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

const swimMap = new Map<string, SwimState>();
const jarEffects = new Map<string, { ripples: Ripple[]; pellets: FallingPellet[]; sparkles: Sparkle[] }>();

function getFx(jarId: string) {
  let fx = jarEffects.get(jarId);
  if (!fx) {
    fx = { ripples: [], pellets: [], sparkles: [] };
    jarEffects.set(jarId, fx);
  }
  return fx;
}

export function triggerJarRipple(jarId: string) {
  const fx = getFx(jarId);
  fx.ripples.push({ x: 0.5, y: 0.17, r: 6, alpha: 0.9 });
}

export function triggerJarPellets(jarId: string, count = 5) {
  const fx = getFx(jarId);
  for (let i = 0; i < count; i++) {
    fx.pellets.push({
      x: 0.34 + Math.random() * 0.32,
      y: 0.16,
      vy: 0.002 + Math.random() * 0.0022,
      life: 1,
    });
  }
  triggerJarRipple(jarId);
}

export function triggerJarSparkles(jarId: string, count = 8) {
  const fx = getFx(jarId);
  for (let i = 0; i < count; i++) {
    fx.sparkles.push({
      x: 0.34 + (Math.random() - 0.5) * 0.28,
      y: 0.18 + Math.random() * 0.06,
      vx: (Math.random() - 0.5) * 0.005,
      vy: -0.004 - Math.random() * 0.006,
      life: 1,
      size: 2.5 + Math.random() * 2.5,
    });
  }
  triggerJarRipple(jarId);
}

// Preload hand-painted sprite icons & betta variants
function loadImg(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

const ketapangImg = loadImg('/assets/icon_ketapang.png');
const eggImg = loadImg('/assets/icon_egg.png');
const koiImg = loadImg('/assets/betta_koi.png');
const halfmoonImg = loadImg('/assets/betta_halfmoon.png');
const crowntailImg = loadImg('/assets/betta_crowntail.png');
const mascotImg = loadImg('/assets/mascot_betta.png');

const INK = '#2b1e16';

function pickBettaSprite(fish: Fish): HTMLImageElement | null {
  if (fish.tail === 'dumbo') return halfmoonImg;
  if (fish.pattern === 'avatar' || fish.pattern === 'koi' || fish.tail === 'plakat') return koiImg;
  if (fish.tail === 'crowntail') return crowntailImg;
  if (fish.tail === 'halfmoon' || fish.tail === 'rosetail') return halfmoonImg;
  return mascotImg;
}

function getSwimState(fishId: string, w: number, h: number): SwimState {
  let s = swimMap.get(fishId);
  if (!s) {
    s = {
      x: w * 0.5,
      y: h * 0.55,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      targetX: w * (0.28 + Math.random() * 0.44),
      targetY: h * (0.38 + Math.random() * 0.34),
      phase: Math.random() * Math.PI * 2,
      lastPick: performance.now(),
    };
    swimMap.set(fishId, s);
  }
  return s;
}

export function renderJarScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  jar: Jar,
  _upgrades: TankUpgrades,
  bubbleCap: number,
  timeMs: number,
  weather: WeatherType = 'sunny'
) {
  ctx.clearRect(0, 0, w, h);

  const now = Date.now();
  const isKetapang = now < jar.ketapangUntil;
  const isFlaring = now < jar.flareUntil;
  const waterTop = h * 0.16;
  const waterBottom = h * 0.94;
  const waterLeft = w * 0.08;
  const waterRight = w * 0.92;
  const waterW = waterRight - waterLeft;
  const waterH = waterBottom - waterTop;
  const fx = getFx(jar.id);

  // Contact shadow sitting on teak shelf
  ctx.fillStyle = 'rgba(43, 30, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, waterBottom + 3, waterW * 0.48, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jar glass body backdrop
  ctx.save();
  roundRect(ctx, waterLeft, waterTop - 10, waterW, waterH + 10, 18);
  ctx.fillStyle = 'rgba(255, 252, 245, 0.42)';
  ctx.fill();
  ctx.clip();

  // Water gradient (bening → teh ketapang → keruh)
  const murk = Math.max(0, (60 - jar.water) / 60);
  const grad = ctx.createLinearGradient(0, waterTop, 0, waterBottom);
  if (isKetapang) {
    grad.addColorStop(0, 'rgba(218, 162, 88, 0.88)');
    grad.addColorStop(0.55, 'rgba(176, 114, 48, 0.92)');
    grad.addColorStop(1, 'rgba(116, 68, 28, 0.95)');
  } else {
    const rTop = Math.round(115 + murk * 18);
    const gTop = Math.round(212 - murk * 48);
    const bTop = Math.round(224 - murk * 105);
    const rBot = Math.round(45 + murk * 26);
    const gBot = Math.round(136 - murk * 32);
    const bBot = Math.round(156 - murk * 70);
    grad.addColorStop(0, `rgba(${rTop}, ${gTop}, ${bTop}, 0.84)`);
    grad.addColorStop(0.55, `rgba(${rBot + 24}, ${gBot + 36}, ${bBot + 38}, 0.89)`);
    grad.addColorStop(1, `rgba(${rBot}, ${gBot - 16}, ${bBot - 22}, 0.95)`);
  }

  ctx.fillStyle = grad;
  ctx.fillRect(waterLeft, waterTop, waterW, waterH);

  // Subtle sunlit caustic rays swaying inside water
  ctx.save();
  ctx.fillStyle = isKetapang ? 'rgba(255, 232, 180, 0.09)' : 'rgba(255, 252, 240, 0.13)';
  for (let i = 0; i < 2; i++) {
    const rayX = waterLeft + waterW * (0.28 + i * 0.36) + Math.sin(timeMs * 0.0008 + i) * 10;
    ctx.beginPath();
    ctx.moveTo(rayX - 10, waterTop);
    ctx.lineTo(rayX + 14, waterTop);
    ctx.lineTo(rayX + 38, waterBottom);
    ctx.lineTo(rayX + 4, waterBottom);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // LED warm spotlight beam (per toples)
  if (jar.hasLed) {
    const beam = ctx.createRadialGradient(w * 0.5, waterTop, 4, w * 0.5, h * 0.55, w * 0.68);
    beam.addColorStop(0, 'rgba(255, 248, 214, 0.42)');
    beam.addColorStop(1, 'rgba(255, 248, 214, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(waterLeft, waterTop, waterW, waterH);
  }

  // Subtle weather ambiance tint (rain / full_moon / golden_hour)
  if (weather === 'full_moon') {
    const moonGlow = ctx.createLinearGradient(0, waterTop, 0, waterBottom);
    moonGlow.addColorStop(0, 'rgba(139, 92, 246, 0.22)');
    moonGlow.addColorStop(1, 'rgba(30, 27, 75, 0.16)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(waterLeft, waterTop, waterW, waterH);
  } else if (weather === 'golden_hour') {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.fillRect(waterLeft, waterTop, waterW, waterH);
  } else if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.lineWidth = 1.2;
    for (let r = 0; r < 4; r++) {
      const rx = waterLeft + ((r * 47 + Math.floor(timeMs * 0.04)) % Math.max(20, waterW));
      const ry = waterTop + ((timeMs * 0.12 + r * 35) % Math.max(20, waterH * 0.45));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + 8);
      ctx.stroke();
    }
  }

  // Pasir sungai & kerikil
  ctx.fillStyle = isKetapang ? '#6f4824' : '#8c7253';
  ctx.beginPath();
  ctx.moveTo(waterLeft, waterBottom);
  for (let x = waterLeft; x <= waterRight; x += 22) {
    ctx.lineTo(x, waterBottom - 16 + Math.sin(x * 0.08 + jar.slotIndex) * 3.5);
  }
  ctx.lineTo(waterRight, waterBottom);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(43, 30, 22, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const pebbleColors = ['#d6c5a9', '#a68a64', '#6b5b4b'];
  for (let i = 0; i < 6; i++) {
    const gx = waterLeft + 18 + ((i * 34 + jar.slotIndex * 19) % Math.max(20, waterW - 36));
    const gy = waterBottom - 7 - (i % 2) * 3;
    ctx.fillStyle = pebbleColors[i % pebbleColors.length];
    ctx.strokeStyle = 'rgba(43, 30, 22, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 7 + (i % 3) * 2, 4.2, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Tanaman air
  drawPlant(ctx, waterLeft + 22, waterBottom - 11, 44, timeMs, 0, isKetapang ? '#4c682f' : '#2f855a');
  drawPlant(ctx, waterRight - 22, waterBottom - 11, 36, timeMs, 1.8, isKetapang ? '#5f7b37' : '#38a169');

  // Dekorasi Toples (Anubias / Kayu Rasamala / Batu Lava)
  if (jar.decor === 'anubias') {
    drawAnubiasDecor(ctx, waterLeft + waterW * 0.52, waterBottom - 11, timeMs);
  } else if (jar.decor === 'rasamala') {
    drawRasamalaDecor(ctx, waterLeft + waterW * 0.48, waterBottom - 10);
  } else if (jar.decor === 'lava_rock') {
    drawLavaRockDecor(ctx, waterLeft + waterW * 0.5, waterBottom - 9);
  }

  // Daun ketapang mengapung
  if (isKetapang) {
    const leafX = waterLeft + waterW * 0.68 + Math.sin(timeMs * 0.001) * 4;
    const leafY = waterTop + 14 + Math.cos(timeMs * 0.0014) * 1.5;
    ctx.save();
    ctx.translate(leafX, leafY);
    ctx.rotate(-1.25 + Math.sin(timeMs * 0.001) * 0.06);
    if (ketapangImg.complete && ketapangImg.naturalWidth > 0) {
      ctx.drawImage(ketapangImg, -20, -24, 40, 48);
    }
    ctx.restore();
  }

  // Aerator bubbles (per toples)
  if (jar.hasFilter) {
    const fxX = waterLeft + 14;
    for (let i = 0; i < 6; i++) {
      const progress = (timeMs * 0.00055 + i * 0.17) % 1;
      const bx = fxX + Math.sin(progress * 10 + i) * 3.5;
      const by = waterBottom - 14 - progress * (waterH - 22);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.strokeStyle = 'rgba(43, 30, 22, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(bx, by, 2.2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Update & draw falling pellets
  for (let i = fx.pellets.length - 1; i >= 0; i--) {
    const p = fx.pellets[i];
    p.y += p.vy;
    p.x += Math.sin(timeMs * 0.01 + i) * 0.0008;
    p.life -= 0.008;
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x * w, p.y * h, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (p.y > 0.84 || p.life <= 0) fx.pellets.splice(i, 1);
  }

  // Render Fish (hand-painted PNG sprites with swim physics & squash-stretch!)
  if (jar.fish) {
    if (jar.fish.hatchesAt && jar.fish.hatchesAt > now) {
      drawEgg(ctx, w * 0.5, h * 0.62, timeMs);
    } else {
      const s = getSwimState(jar.fish.id, w, h);
      const dt = 0.016;
      const speed = isFlaring ? 1.55 : jar.fish.stage === 'fry' ? 0.58 : 0.92;

      if (isFlaring) {
        s.targetX = waterRight - 48;
        s.targetY = h * 0.52;
      } else if (fx.pellets.length > 0) {
        const nearest = fx.pellets[0];
        s.targetX = nearest.x * w;
        s.targetY = nearest.y * h + 8;
      } else if (timeMs - s.lastPick > 2400 + jar.slotIndex * 300) {
        s.targetX = waterLeft + 44 + Math.random() * Math.max(20, waterW - 88);
        s.targetY = waterTop + 44 + Math.random() * Math.max(20, waterH - 86);
        s.lastPick = timeMs;
      }

      const dx = s.targetX - s.x;
      const dy = s.targetY - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        s.vx += ((dx / dist) * 44 * speed - s.vx) * 0.045;
        s.vy += ((dy / dist) * 24 * speed - s.vy) * 0.045;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.x = Math.max(waterLeft + 34, Math.min(waterRight - 34, s.x));
      s.y = Math.max(waterTop + 36, Math.min(waterBottom - 36, s.y));

      if (Math.abs(s.vx) > 2.2) s.facing = s.vx > 0 ? 1 : -1;
      if (isFlaring) s.facing = 1;

      s.phase += isFlaring ? 0.24 : 0.11;
      drawPaintedBetta(ctx, jar.fish, s.x, s.y, s.facing, s.phase, isFlaring, timeMs);
    }
  }

  // Sarang Busa (Bubble Nest)
  const fillRatio = bubbleCap > 0 ? Math.min(1, jar.bubbleBank / bubbleCap) : 0;
  const bubbleCount = jar.fish ? Math.min(18, Math.floor(jar.bubbleBank > 0 ? 3 + fillRatio * 15 : 0)) : 0;
  if (bubbleCount > 0) {
    const nestCx = waterLeft + waterW * 0.34;
    for (let i = 0; i < bubbleCount; i++) {
      const spreadX = ((i * 17) % 52) - 26;
      const row = Math.floor(i / 6);
      const bx = nestCx + spreadX + Math.sin(timeMs * 0.002 + i) * 1.5;
      const by = waterTop + 5 + row * 4.5 + Math.cos(timeMs * 0.003 + i) * 0.8;
      const r = 3.2 + (i % 3) * 1.4;
      ctx.fillStyle = fillRatio > 0.7 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(255, 252, 240, 0.78)';
      ctx.strokeStyle = 'rgba(43, 30, 22, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Water surface ripples
  for (let i = fx.ripples.length - 1; i >= 0; i--) {
    const rp = fx.ripples[i];
    rp.r += 1.25;
    rp.alpha -= 0.025;
    if (rp.alpha <= 0 || rp.r <= 0) {
      fx.ripples.splice(i, 1);
      continue;
    }
    ctx.strokeStyle = `rgba(255, 252, 240, ${rp.alpha})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(rp.x * w, rp.y * h, rp.r, rp.r * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Harvest sparkle bursts (guard radius > 0 agar ctx.arc tidak melempar IndexSizeError)
  for (let i = fx.sparkles.length - 1; i >= 0; i--) {
    const sp = fx.sparkles[i];
    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.life -= 0.028;
    const radius = sp.size * sp.life;
    if (sp.life <= 0 || radius <= 0.1) {
      fx.sparkles.splice(i, 1);
      continue;
    }
    ctx.fillStyle = `rgba(253, 224, 71, ${sp.life})`;
    ctx.beginPath();
    ctx.arc(sp.x * w, sp.y * h, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Water surface wave line
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.72)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let x = waterLeft; x <= waterRight; x += 8) {
    const wy = waterTop + 2 + Math.sin(x * 0.08 + timeMs * 0.003) * 1.8;
    if (x === waterLeft) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  // Glass reflection shine
  ctx.fillStyle = 'rgba(255, 252, 245, 0.34)';
  ctx.beginPath();
  ctx.roundRect(waterLeft + 7, waterTop + 12, 9, waterH - 36, 6);
  ctx.fill();

  ctx.restore();

  // Glass Jar Outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  roundRect(ctx, waterLeft, waterTop - 10, waterW, waterH + 10, 18);
  ctx.stroke();

  // Jar rim
  ctx.fillStyle = 'rgba(255, 252, 245, 0.72)';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(waterLeft - 5, waterTop - 16, waterW + 10, 9, 5);
  ctx.fill();
  ctx.stroke();

  // Mini Cermin saat Flaring aktif
  if (isFlaring) {
    ctx.save();
    ctx.fillStyle = '#c8963e';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(waterRight + 2, h * 0.34, 9, h * 0.34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(waterRight + 3.5, h * 0.37, 3.5, h * 0.28);
    ctx.restore();
  }
}

const albinoSpriteCache = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

function getAlbinoSprite(sprite: HTMLImageElement): HTMLCanvasElement | null {
  if (!sprite.complete || sprite.naturalWidth === 0) return null;
  const cached = albinoSpriteCache.get(sprite);
  if (cached) return cached;
  try {
    const off = document.createElement('canvas');
    off.width = sprite.naturalWidth;
    off.height = sprite.naturalHeight;
    const octx = off.getContext('2d');
    if (!octx) return null;
    octx.drawImage(sprite, 0, 0);
    const imgData = octx.getImageData(0, 0, off.width, off.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 10) continue;
      // Konversi ke putih mutiara / gading (jalan di semua browser termasuk Safari/iOS)
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      if (lum < 0.18) {
        d[i] = Math.round(92 + lum * 120);
        d[i + 1] = Math.round(68 + lum * 100);
        d[i + 2] = Math.round(74 + lum * 90);
      } else {
        const lift = Math.min(1, 0.68 + lum * 0.34);
        d[i] = Math.min(255, Math.round(255 * lift));
        d[i + 1] = Math.min(255, Math.round(246 * lift));
        d[i + 2] = Math.min(255, Math.round(238 * lift));
      }
    }
    octx.putImageData(imgData, 0, 0);
    albinoSpriteCache.set(sprite, off);
    return off;
  } catch {
    return null;
  }
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPaintedBetta(
  ctx: CanvasRenderingContext2D,
  fish: Fish,
  x: number,
  y: number,
  facing: number,
  phase: number,
  isFlaring: boolean,
  timeMs: number
) {
  const sprite = pickBettaSprite(fish);
  const stageScale = fish.stage === 'fry' ? 0.5 : fish.stage === 'juvenile' ? 0.78 : 1.0;
  const flareScale = isFlaring ? 1.15 : 1.0;

  // Natural squash-and-stretch + gentle pitch bobbing
  const bobY = Math.sin(phase * 0.85) * 3.5;
  const stretchX = 1 + Math.sin(phase) * (isFlaring ? 0.08 : 0.045);
  const squashY = 1 - Math.sin(phase) * (isFlaring ? 0.05 : 0.025);
  const tilt = Math.sin(phase * 0.7) * (isFlaring ? 0.09 : 0.045);

  // 1. Aura mutasi di belakang ikan (selalu tampil di semua browser termasuk Safari/iOS)
  if (fish.mutation !== 'normal') {
    ctx.save();
    ctx.translate(x, y + bobY);
    const auraR = 46 * stageScale * flareScale;
    if (fish.mutation === 'biolum') {
      const pulse = 0.88 + Math.sin(timeMs * 0.0055) * 0.16;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR * 1.25 * pulse);
      g.addColorStop(0, 'rgba(56, 189, 248, 0.58)');
      g.addColorStop(0.5, 'rgba(34, 211, 238, 0.24)');
      g.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, auraR * 1.25 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (fish.mutation === 'iridescent') {
      const shift = (timeMs * 0.08) % 360;
      const g = ctx.createRadialGradient(0, 0, 3, 0, 0, auraR * 1.15);
      g.addColorStop(0, `hsla(${shift}, 95%, 72%, 0.42)`);
      g.addColorStop(0.55, `hsla(${(shift + 95) % 360}, 92%, 68%, 0.2)`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, auraR * 1.15, 0, Math.PI * 2);
      ctx.fill();
    } else if (fish.mutation === 'albino') {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR * 1.05);
      g.addColorStop(0, 'rgba(255, 250, 235, 0.55)');
      g.addColorStop(0.6, 'rgba(253, 224, 71, 0.18)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, auraR * 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Sprite utama dengan efek warna & mutasi
  ctx.save();
  ctx.translate(x, y + bobY);
  ctx.scale(facing * stageScale * flareScale * stretchX, stageScale * flareScale * squashY);
  ctx.rotate(tilt);

  const hueShift = getColorHueShift(fish.primaryColor);
  let drawSource: CanvasImageSource | null = sprite;

  if (fish.mutation === 'biolum') {
    const glowPulse = 18 + Math.sin(timeMs * 0.006) * 7;
    ctx.shadowColor = fish.accentColor || '#38bdf8';
    ctx.shadowBlur = glowPulse;
    ctx.filter = `hue-rotate(${hueShift}deg) brightness(1.22) saturate(1.65)`;
  } else if (fish.mutation === 'iridescent') {
    const rainbowHue = Math.round((hueShift + Math.sin(timeMs * 0.0024) * 75 + 360) % 360);
    ctx.shadowColor = `hsl(${(timeMs * 0.1) % 360}, 95%, 70%)`;
    ctx.shadowBlur = 10;
    ctx.filter = `hue-rotate(${rainbowHue}deg) brightness(1.12) saturate(1.48)`;
  } else if (fish.mutation === 'albino') {
    const albinoCanvas = sprite ? getAlbinoSprite(sprite) : null;
    if (albinoCanvas) {
      drawSource = albinoCanvas;
    } else {
      ctx.filter = 'grayscale(0.95) brightness(1.45) contrast(0.92) sepia(0.18)';
    }
    ctx.shadowColor = 'rgba(255, 250, 235, 0.9)';
    ctx.shadowBlur = 10;
  } else if (hueShift !== 0) {
    ctx.filter = `hue-rotate(${hueShift}deg) saturate(1.06)`;
  }

  if (drawSource && sprite && sprite.complete && sprite.naturalWidth > 0) {
    const drawW = 86;
    const drawH = (sprite.naturalHeight / sprite.naturalWidth) * drawW;
    ctx.drawImage(drawSource, -drawW / 2, -drawH / 2, drawW, drawH);
  } else {
    ctx.fillStyle = fish.mutation === 'albino' ? '#fffaf0' : fish.primaryColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Sirip telinga lebar putih mutiara khusus ekor Dumbo Ear (Seri Nusantara)
  if (fish.tail === 'dumbo') {
    ctx.save();
    ctx.filter = 'none';
    ctx.shadowBlur = 0;
    const flap = Math.sin(phase * 1.45) * 0.28;
    ctx.translate(10, 5);
    ctx.rotate(-0.35 + flap);
    const earGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
    earGrad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    earGrad.addColorStop(0.7, 'rgba(241, 245, 249, 0.78)');
    earGrad.addColorStop(1, 'rgba(226, 232, 240, 0.2)');
    ctx.fillStyle = earGrad;
    ctx.strokeStyle = 'rgba(43, 30, 22, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 7, 11, 15, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Kilau sisik tembaga-biru khusus corak Avatar Copper (Seri Nusantara)
  if (fish.pattern === 'avatar') {
    ctx.save();
    ctx.filter = 'none';
    ctx.shadowBlur = 0;
    const glint = 0.45 + 0.55 * Math.abs(Math.sin(timeMs * 0.004));
    ctx.fillStyle = `rgba(251, 191, 36, ${glint * 0.85})`;
    for (let g = 0; g < 4; g++) {
      ctx.beginPath();
      ctx.arc(-10 + g * 8, -3 + (g % 2) * 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(56, 189, 248, ${glint * 0.75})`;
    for (let g = 0; g < 3; g++) {
      ctx.beginPath();
      ctx.arc(-6 + g * 9, 4 - (g % 2) * 4, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  // 3. Partikel mutasi di sekitar ikan (tampil di semua perangkat)
  if (fish.mutation === 'iridescent') {
    const orbit = 30 * stageScale * flareScale;
    const colors = ['#fde047', '#38bdf8', '#f472b6', '#ffffff'];
    for (let i = 0; i < 4; i++) {
      const a = timeMs * 0.0024 + i * (Math.PI / 2);
      const sx = x + Math.cos(a) * orbit;
      const sy = y + bobY + Math.sin(a * 1.2) * (orbit * 0.58);
      const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(timeMs * 0.005 + i * 1.7));
      drawFourPointStar(ctx, sx, sy, (4.2 + (i % 2) * 1.5) * stageScale, colors[i], twinkle);
    }
  } else if (fish.mutation === 'biolum') {
    const orbit = 32 * stageScale * flareScale;
    for (let i = 0; i < 5; i++) {
      const a = timeMs * 0.002 + i * 1.25;
      const bx = x - facing * (10 + i * 5) * stageScale + Math.cos(a) * (orbit * 0.55);
      const by = y + bobY + Math.sin(a * 1.3 + i) * (orbit * 0.52);
      const pulse = 0.45 + 0.55 * Math.abs(Math.sin(timeMs * 0.006 + i));
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : (fish.accentColor || '#a855f7');
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(bx, by, (2.2 + (i % 2) * 1.2) * stageScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (fish.mutation === 'albino') {
    for (let i = 0; i < 2; i++) {
      const a = timeMs * 0.0018 + i * Math.PI;
      const sx = x + Math.cos(a) * 24 * stageScale;
      const sy = y + bobY + Math.sin(a) * 14 * stageScale;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeMs * 0.004 + i * 2.1));
      drawFourPointStar(ctx, sx, sy, 4 * stageScale, '#fffbeb', twinkle);
    }
  }
}

function drawPlant(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  timeMs: number,
  offset: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const sway = Math.sin(timeMs * 0.0022 + offset) * 6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.5, y - height * 0.5, x + sway, y - height);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway * 0.5, y - height * 0.5, x + sway, y - height);
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.quadraticCurveTo(x + 9 + sway * 0.4, y - height * 0.4, x + 12 + sway * 0.8, y - height * 0.7);
  ctx.stroke();

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 4, y);
  ctx.quadraticCurveTo(x + 9 + sway * 0.4, y - height * 0.4, x + 12 + sway * 0.8, y - height * 0.7);
  ctx.stroke();
  ctx.restore();
}

function drawEgg(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeMs: number
) {
  const wobble = Math.sin(timeMs * 0.01) * 0.14;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(wobble);
  if (eggImg.complete && eggImg.naturalWidth > 0) {
    ctx.drawImage(eggImg, -26, -26, 52, 52);
  }
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function getColorHueShift(hex: string): number {
  const map: Record<string, number> = {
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
  return map[hex.toLowerCase()] ?? 0;
}

function drawAnubiasDecor(ctx: CanvasRenderingContext2D, x: number, y: number, timeMs: number) {
  ctx.save();
  const sway = Math.sin(timeMs * 0.0018) * 2.5;
  const leaves = [
    { dx: -16, dy: -22, rot: -0.55, rx: 12, ry: 6 },
    { dx: 14, dy: -24, rot: 0.5, rx: 12, ry: 6 },
    { dx: -4, dy: -34, rot: -0.1, rx: 11, ry: 6.5 },
  ];
  for (const lf of leaves) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + lf.dx * 0.4, y + lf.dy * 0.5, x + lf.dx + sway, y + lf.dy);
    ctx.stroke();

    ctx.save();
    ctx.translate(x + lf.dx + sway, y + lf.dy);
    ctx.rotate(lf.rot);
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.rx, lf.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawRasamalaDecor(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.quadraticCurveTo(x - 4, y - 22, x + 22, y - 34);
  ctx.moveTo(x - 2, y - 16);
  ctx.quadraticCurveTo(x - 12, y - 28, x - 20, y - 38);
  ctx.stroke();

  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(x - 18, y);
  ctx.quadraticCurveTo(x - 4, y - 22, x + 22, y - 34);
  ctx.moveTo(x - 2, y - 16);
  ctx.quadraticCurveTo(x - 12, y - 28, x - 20, y - 38);
  ctx.stroke();
  ctx.restore();
}

function drawLavaRockDecor(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.fillStyle = '#573d36';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 24, y + 2);
  ctx.lineTo(x - 16, y - 18);
  ctx.lineTo(x + 2, y - 24);
  ctx.lineTo(x + 18, y - 14);
  ctx.lineTo(x + 24, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3b2722';
  ctx.beginPath();
  ctx.arc(x - 6, y - 10, 2.2, 0, Math.PI * 2);
  ctx.arc(x + 8, y - 8, 2.5, 0, Math.PI * 2);
  ctx.arc(x + 1, y - 16, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
