import React, { useEffect, useRef, useState } from 'react';
import { Download, Share2, Sparkles, X } from 'lucide-react';
import {
  MUTATION_LABELS,
  PATTERN_LABELS,
  RARITY_BORDER,
  RARITY_COLORS,
  RARITY_LABELS,
  SHOP_LEVELS,
  STAGE_LABELS,
  TAIL_LABELS,
} from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { Fish, ShopLevel } from '../types/game';

interface FishCardModalProps {
  fish: Fish;
  incomePerSec: number;
  onClose: () => void;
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

function getSpritePath(fish: Fish): string {
  if (fish.tail === 'dumbo') return '/assets/betta_halfmoon.png';
  if (fish.pattern === 'avatar' || fish.pattern === 'koi' || fish.tail === 'plakat') {
    return '/assets/betta_koi.png';
  }
  if (fish.tail === 'crowntail') return '/assets/betta_crowntail.png';
  if (fish.tail === 'halfmoon' || fish.tail === 'rosetail') return '/assets/betta_halfmoon.png';
  return '/assets/mascot_betta.png';
}

export const FishCardModal: React.FC<FishCardModalProps> = ({
  fish,
  incomePerSec,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const session = useGameStore((s) => s.session);
  const equippedTitle = useGameStore((s) => s.equippedTitle);
  const shopLevel = (useGameStore((s) => s.shopLevel ?? 1) as ShopLevel);
  const showToast = useGameStore((s) => s.showToast);
  const [ready, setReady] = useState(false);

  const ownerName = session?.username || 'Juragan Cupang';
  const shopName = SHOP_LEVELS[shopLevel].name;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 600;
    const H = 800;
    canvas.width = W;
    canvas.height = H;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = getSpritePath(fish);

    const drawCard = () => {
      // 1. Warm parchment background
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#fbf4e4');
      bg.addColorStop(1, '#ede0c4');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Outer teak & rarity border
      ctx.strokeStyle = '#2b1e16';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(14, 14, W - 28, H - 28, 28);
      ctx.stroke();

      ctx.strokeStyle = RARITY_BORDER[fish.rarity];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(24, 24, W - 48, H - 48, 22);
      ctx.stroke();

      // 2. Top header bar
      ctx.fillStyle = '#2b1e16';
      ctx.font = '800 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('JURAGAN CUPANG • KARTU KOLEKSI', 46, 66);

      // Rarity pill
      const rLabel = RARITY_LABELS[fish.rarity].toUpperCase();
      ctx.fillStyle = RARITY_COLORS[fish.rarity];
      ctx.beginPath();
      ctx.roundRect(W - 160, 42, 114, 32, 16);
      ctx.fill();
      ctx.strokeStyle = '#2b1e16';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rLabel, W - 103, 63);

      // 3. Showcase Jar Window
      const boxX = 46;
      const boxY = 92;
      const boxW = W - 92;
      const boxH = 360;
      const waterGrad = ctx.createLinearGradient(0, boxY, 0, boxY + boxH);
      waterGrad.addColorStop(0, '#78d5e3');
      waterGrad.addColorStop(0.65, '#3b9eb3');
      waterGrad.addColorStop(1, '#1e5b70');
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 24);
      ctx.fill();
      ctx.strokeStyle = '#2b1e16';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Mutation aura behind fish
      const cx = W / 2;
      const cy = boxY + boxH / 2;
      if (fish.mutation !== 'normal') {
        const aura = ctx.createRadialGradient(cx, cy, 12, cx, cy, 145);
        if (fish.mutation === 'biolum') {
          aura.addColorStop(0, 'rgba(56, 189, 248, 0.7)');
          aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
        } else if (fish.mutation === 'iridescent') {
          aura.addColorStop(0, 'rgba(244, 114, 182, 0.55)');
          aura.addColorStop(0.5, 'rgba(250, 204, 21, 0.3)');
          aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
        } else {
          aura.addColorStop(0, 'rgba(255, 251, 235, 0.75)');
          aura.addColorStop(1, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(cx, cy, 145, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw fish sprite
      if (img.complete && img.naturalWidth > 0) {
        ctx.save();
        const hue = COLOR_HUE_MAP[fish.primaryColor.toLowerCase()] ?? 0;
        if (fish.mutation === 'albino') {
          ctx.filter = 'grayscale(0.95) brightness(1.45) contrast(0.92) sepia(0.18)';
        } else if (fish.mutation === 'biolum') {
          ctx.filter = `hue-rotate(${hue}deg) brightness(1.22) saturate(1.65)`;
        } else if (fish.mutation === 'iridescent') {
          ctx.filter = `hue-rotate(${(hue + 28) % 360}deg) brightness(1.14) saturate(1.5)`;
        } else if (hue !== 0) {
          ctx.filter = `hue-rotate(${hue}deg) saturate(1.06)`;
        }
        const drawW = 280;
        const drawH = (img.naturalHeight / img.naturalWidth) * drawW;
        ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
        ctx.restore();
      }

      // 4. Fish Name & Generation
      ctx.fillStyle = '#2b1e16';
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fish.name, W / 2, 502);

      ctx.fillStyle = '#6b4f3a';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.fillText(
        `${STAGE_LABELS[fish.stage]} • Generasi G${fish.generation} • +${incomePerSec.toFixed(1)} Koin/dtk`,
        W / 2,
        532
      );

      // 5. Stat grid (2x2)
      const stats = [
        { k: 'EKOR', v: TAIL_LABELS[fish.tail] },
        { k: 'CORAK', v: PATTERN_LABELS[fish.pattern] },
        { k: 'MUTASI', v: MUTATION_LABELS[fish.mutation] },
        { k: 'KELANGKAAN', v: RARITY_LABELS[fish.rarity] },
      ];
      stats.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const sx = 46 + col * 260;
        const sy = 556 + row * 74;
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.roundRect(sx, sy, 248, 60, 14);
        ctx.fill();
        ctx.strokeStyle = '#c8b496';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#7c5d46';
        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(st.k, sx + 14, sy + 22);

        ctx.fillStyle = '#2b1e16';
        ctx.font = '800 17px system-ui, sans-serif';
        ctx.fillText(st.v, sx + 14, sy + 46);
      });

      // 6. Owner footer
      ctx.fillStyle = '#3e2723';
      ctx.beginPath();
      ctx.roundRect(46, 712, W - 92, 48, 14);
      ctx.fill();
      ctx.fillStyle = '#fbf4e4';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'left';
      const ownerLine = equippedTitle ? `${ownerName} (${equippedTitle})` : ownerName;
      ctx.fillText(`Milik: ${ownerLine}`, 64, 742);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(shopName, W - 64, 742);

      setReady(true);
    };

    img.onload = drawCard;
    img.onerror = drawCard;
  }, [fish, incomePerSec, ownerName, equippedTitle, shopName]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `juragan-cupang-${fish.name.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast(`Kartu Pamer ${fish.name} berhasil diunduh!`, 'success');
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (navigator.share) {
      try {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png')
        );
        if (blob) {
          const file = new File([blob], `cupang-${fish.name}.png`, { type: 'image/png' });
          if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
              title: `Cupang ${fish.name} — Juragan Cupang`,
              text: `Lihat cupang ${RARITY_LABELS[fish.rarity]} milikku di Juragan Cupang!`,
              files: [file],
            });
            return;
          }
        }
      } catch {
        // user cancelled or unsupported
      }
    }
    handleDownload();
  };

  return (
    <div className="overlay" style={{ zIndex: 115 }} onClick={onClose}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Sparkles size={18} color="#b45309" /> Kartu Pamer Cupang
          </h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="fish-card-preview-wrap">
          <canvas ref={canvasRef} className="fish-card-canvas" />
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <button className="btn primary full" disabled={!ready} onClick={handleDownload}>
            <Download size={14} /> Unduh PNG
          </button>
          <button className="btn emerald full" disabled={!ready} onClick={handleShare}>
            <Share2 size={14} /> Bagikan
          </button>
        </div>
      </div>
    </div>
  );
};
