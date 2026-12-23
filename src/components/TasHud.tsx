import React, { useEffect, useState } from 'react';
import {
  Backpack,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Coins,
  Droplet,
  Lock,
  ShoppingBag,
  Sparkles,
  Unlock,
  Wrench,
  X,
  Leaf,
  TreePine,
  Mountain,
} from 'lucide-react';
import {
  CARE_COSTS,
  PATTERN_LABELS,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_LABELS,
  STAGE_LABELS,
  TAIL_LABELS,
} from '../data/catalog';
import { getFishSellValue } from '../engine/economy';
import { useGameStore } from '../store/useGameStore';
import { Rarity } from '../types/game';
import { formatCompactId } from '../utils/format';
import { FishThumb } from './FishThumb';

export type EquippedTool =
  | { type: 'pellet' }
  | { type: 'jentik' }
  | { type: 'ketapang' }
  | { type: 'filter' }
  | { type: 'ledLight' }
  | { type: 'anubias' }
  | { type: 'rasamala' }
  | { type: 'lava_rock' }
  | { type: 'water' }
  | { type: 'flare' }
  | { type: 'fish'; fishId: string }
  | null;

interface TasHudProps {
  equippedTool: EquippedTool;
  onSelectTool: (tool: EquippedTool) => void;
  onDragToolChange: (tool: EquippedTool) => void;
  onOpenEquipShop: () => void;
}

export function getToolLabel(tool: EquippedTool, storedFishName?: string): string {
  if (!tool) return '';
  switch (tool.type) {
    case 'pellet':
      return 'Pelet';
    case 'jentik':
      return 'Jentik';
    case 'ketapang':
      return 'Daun Ketapang';
    case 'filter':
      return 'Filter';
    case 'ledLight':
      return 'Lampu LED';
    case 'anubias':
      return 'Anubias';
    case 'rasamala':
      return 'Rasamala';
    case 'lava_rock':
      return 'Batu Lava';
    case 'water':
      return 'Ganti Air';
    case 'flare':
      return 'Cermin Flaring';
    case 'fish':
      return storedFishName || 'Ikan';
  }
}

export const TasHud: React.FC<TasHudProps> = ({
  equippedTool,
  onSelectTool,
  onDragToolChange,
  onOpenEquipShop,
}) => {
  const [tab, setTab] = useState<'tools' | 'fish' | 'codex'>('tools');
  const [collapsed, setCollapsed] = useState(false);
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmSellId) return;
    const t = setTimeout(() => setConfirmSellId(null), 10000);
    return () => clearTimeout(t);
  }, [confirmSellId]);

  const jars = useGameStore((s) => s.jars);
  const inventory = useGameStore((s) => s.inventory);
  const storedFish = useGameStore((s) => s.storedFish);
  const tankUpgrades = useGameStore((s) => s.tankUpgrades);
  const collectionLog = useGameStore((s) => s.collectionLog);
  const sellStoredFish = useGameStore((s) => s.sellStoredFish);
  const toggleFishLock = useGameStore((s) => s.toggleFishLock);
  const careAllJars = useGameStore((s) => s.careAllJars);

  const now = Date.now();
  const needsCareCount = jars.filter(
    (j) =>
      j.fish &&
      !j.fish.isEggPending &&
      !(j.fish.hatchesAt && j.fish.hatchesAt > now) &&
      !j.fish.isListed &&
      (j.water < 75 || j.hunger < 75)
  ).length;

  const isSameTool = (a: EquippedTool, b: EquippedTool): boolean => {
    if (!a || !b) return false;
    if (a.type !== b.type) return false;
    if (a.type === 'fish' && b.type === 'fish') return a.fishId === b.fishId;
    return true;
  };

  const toggleTool = (tool: NonNullable<EquippedTool>) => {
    if (isSameTool(equippedTool, tool)) {
      onSelectTool(null);
    } else {
      onSelectTool(tool);
    }
  };

  const startDrag = (e: React.DragEvent, tool: NonNullable<EquippedTool>) => {
    e.dataTransfer.setData('application/json', JSON.stringify(tool));
    e.dataTransfer.effectAllowed = 'move';
    onDragToolChange(tool);
  };

  const endDrag = () => {
    onDragToolChange(null);
  };

  const activeFishName =
    equippedTool?.type === 'fish'
      ? storedFish.find((f) => f.id === equippedTool.fishId)?.name
      : undefined;

  return (
    <section className={`tas-hud ${collapsed ? 'collapsed' : ''}`} aria-label="Tas Penyimpanan">
      <div className="tas-hud-header">
        <div className="tas-hud-tabs">
          <span className="tas-title">
            <Backpack size={15} color="#1e6b52" /> <span className="hide-mobile">Tas</span>
          </span>
          <button
            className={`tas-tab ${tab === 'tools' ? 'active' : ''}`}
            onClick={() => {
              setTab('tools');
              setCollapsed(false);
            }}
          >
            <span className="hide-mobile">Pakan &amp;&nbsp;</span>Alat
          </button>
          <button
            className={`tas-tab ${tab === 'fish' ? 'active' : ''}`}
            onClick={() => {
              setTab('fish');
              setCollapsed(false);
            }}
          >
            Ikan ({storedFish.length})
          </button>
          <button
            className={`tas-tab ${tab === 'codex' ? 'active' : ''}`}
            onClick={() => {
              setTab('codex');
              setCollapsed(false);
            }}
          >
            <BookOpen size={12} /> {collectionLog.length}
            <span className="hide-mobile">&nbsp;(+{collectionLog.length * 3}%)</span>
          </button>
        </div>

        <div className="tas-hud-right">
          {equippedTool && (
            <button
              className="equipped-pill"
              title="Batalkan item aktif"
              onClick={() => onSelectTool(null)}
            >
              <span>
                {equippedTool.type === 'fish'
                  ? 'Taruh'
                  : equippedTool.type === 'filter' || equippedTool.type === 'ledLight' || equippedTool.type === 'anubias' || equippedTool.type === 'rasamala' || equippedTool.type === 'lava_rock'
                  ? 'Pasang'
                  : 'Pakai'}
                : <b>{getToolLabel(equippedTool, activeFishName)}</b>
              </span>
              <X size={13} />
            </button>
          )}
          <button
            className={`care-all-btn ${needsCareCount > 0 ? 'has-need' : ''}`}
            title="Rawat Semua: ganti air toples keruh (<75%) & beri Pelet ikan lapar (<75%)"
            onClick={() => careAllJars()}
          >
            <Sparkles size={12} />
            <span className="hide-mobile">Rawat</span>
            {needsCareCount > 0 && <span className="care-all-badge">{needsCareCount}</span>}
          </button>
          <button
            className="btn-ico sm tas-shop-btn"
            title="Beli Pakan & Alat"
            aria-label="Toko Alat"
            onClick={onOpenEquipShop}
          >
            <Wrench size={14} />
          </button>
          <button
            className="btn-ico sm"
            title={collapsed ? 'Buka Tas' : 'Kecilkan Tas'}
            aria-label={collapsed ? 'Buka Tas' : 'Kecilkan Tas'}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="tas-hud-body">
          {tab === 'tools' && (
            <div className="hotbar-strip">
              {inventory.pellet > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'pellet' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'pellet' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'pellet' })}
                  title="Pelet Biasa (+40% kenyang) — klik lalu tap toples, atau geser ke toples"
                >
                  <img src="/assets/icon_pellet.png" alt="Pelet" className="hotbar-img" />
                  <span className="hotbar-label">Pelet</span>
                  <span className="hotbar-qty">×{inventory.pellet}</span>
                </button>
              )}

              {inventory.jentik > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'jentik' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'jentik' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'jentik' })}
                  title="Jentik Nyamuk (+70% kenyang, 2× tumbuh) — klik lalu tap toples, atau geser ke toples"
                >
                  <img src="/assets/icon_jentik.png" alt="Jentik" className="hotbar-img" />
                  <span className="hotbar-label">Jentik</span>
                  <span className="hotbar-qty">×{inventory.jentik}</span>
                </button>
              )}

              {inventory.ketapang > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'ketapang' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'ketapang' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'ketapang' })}
                  title="Daun Ketapang (1,5× koin selama 5 menit) — klik lalu tap toples, atau geser ke toples"
                >
                  <img src="/assets/icon_ketapang.png" alt="Ketapang" className="hotbar-img" />
                  <span className="hotbar-label">Ketapang</span>
                  <span className="hotbar-qty">×{inventory.ketapang}</span>
                </button>
              )}

              {inventory.filter > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'filter' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'filter' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'filter' })}
                  title="Filter / Aerator Mini (air awet +60%) — pasang di toples pilihanmu"
                >
                  <img src="/assets/icon_filter.png" alt="Filter" className="hotbar-img" />
                  <span className="hotbar-label">Filter</span>
                  <span className="hotbar-qty">×{inventory.filter}</span>
                </button>
              )}

              {inventory.ledLight > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'ledLight' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'ledLight' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'ledLight' })}
                  title="Lampu LED Aquascape (+1,25× koin) — pasang di toples pilihanmu"
                >
                  <img src="/assets/icon_led.png" alt="LED" className="hotbar-img" />
                  <span className="hotbar-label">LED</span>
                  <span className="hotbar-qty">×{inventory.ledLight}</span>
                </button>
              )}

              {inventory.anubias > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'anubias' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'anubias' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'anubias' })}
                  title="Tanaman Anubias (Air awet +20%) — pasang di toples"
                >
                  <span className="hotbar-ico teal">
                    <Leaf size={18} color="#15803d" />
                  </span>
                  <span className="hotbar-label">Anubias</span>
                  <span className="hotbar-qty">×{inventory.anubias}</span>
                </button>
              )}

              {inventory.rasamala > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'rasamala' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'rasamala' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'rasamala' })}
                  title="Kayu Rasamala (+12% Koin/s) — pasang di toples"
                >
                  <span className="hotbar-ico amber">
                    <TreePine size={18} color="#7c4a21" />
                  </span>
                  <span className="hotbar-label">Rasamala</span>
                  <span className="hotbar-qty">×{inventory.rasamala}</span>
                </button>
              )}

              {inventory.lava_rock > 0 && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'lava_rock' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'lava_rock' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'lava_rock' })}
                  title="Batu Lava (+15% Busa & +6% Koin) — pasang di toples"
                >
                  <span className="hotbar-ico gold">
                    <Mountain size={18} color="#573d36" />
                  </span>
                  <span className="hotbar-label">Batu Lava</span>
                  <span className="hotbar-qty">×{inventory.lava_rock}</span>
                </button>
              )}

              {tankUpgrades.mirror && (
                <button
                  className={`hotbar-slot ${isSameTool(equippedTool, { type: 'flare' }) ? 'equipped' : ''}`}
                  draggable
                  onDragStart={(e) => startDrag(e, { type: 'flare' })}
                  onDragEnd={endDrag}
                  onClick={() => toggleTool({ type: 'flare' })}
                  title="Cermin Flaring (1,5× koin 2 menit) — klik lalu tap toples, atau geser ke toples"
                >
                  <img src="/assets/icon_mirror.png" alt="Cermin" className="hotbar-img" />
                  <span className="hotbar-label">Cermin</span>
                  <span className="hotbar-qty">1,5×</span>
                </button>
              )}

              <button
                className={`hotbar-slot ${isSameTool(equippedTool, { type: 'water' }) ? 'equipped' : ''}`}
                draggable
                onDragStart={(e) => startDrag(e, { type: 'water' })}
                onDragEnd={endDrag}
                onClick={() => toggleTool({ type: 'water' })}
                title={`Ganti Air (100% jernih, ${CARE_COSTS.waterChange} Koin) — klik lalu tap toples, atau geser ke toples`}
              >
                <span className="hotbar-ico blue">
                  <Droplet size={18} color="#1d4ed8" />
                </span>
                <span className="hotbar-label">Air</span>
                <span className="hotbar-qty coin">
                  <Coins size={10} /> {CARE_COSTS.waterChange}
                </span>
              </button>

              <button
                className="hotbar-slot shop-shortcut"
                onClick={onOpenEquipShop}
                title="Beli stok pakan & alat"
              >
                <ShoppingBag size={18} color="#235789" />
                <span className="hotbar-label">+ Beli</span>
              </button>
            </div>
          )}

          {tab === 'fish' && (
            storedFish.length === 0 ? (
              <div className="tas-empty-hint">
                Tas ikan kosong. Simpan ikan dari Status Toples atau beli di Toko Telur.
              </div>
            ) : (
              <div className="hotbar-strip">
                {storedFish.map((f) => {
                  const isEgg = Boolean(f.isEggPending || (f.hatchesAt && f.hatchesAt > Date.now()));
                  const sellVal = getFishSellValue(f);
                  const active = isSameTool(equippedTool, { type: 'fish', fishId: f.id });
                  return (
                    <div
                      key={f.id}
                      className={`hotbar-slot fish-slot ${active ? 'equipped' : ''}`}
                      style={{
                        background: RARITY_BG[f.rarity],
                        borderColor: RARITY_BORDER[f.rarity],
                      }}
                      draggable
                      onDragStart={(e) => startDrag(e, { type: 'fish', fishId: f.id })}
                      onDragEnd={endDrag}
                      onClick={() => toggleTool({ type: 'fish', fishId: f.id })}
                      title={`${f.name} (${RARITY_LABELS[f.rarity]} • ${isEgg ? 'Telur' : STAGE_LABELS[f.stage]}) — geser atau tap toples kosong`}
                    >
                      {!isEgg && (
                        <button
                          className={`fish-lock-mini ${f.locked ? 'locked' : ''}`}
                          title={f.locked ? 'Buka kunci ikan' : 'Kunci ikan favorit'}
                          aria-label={f.locked ? 'Buka kunci ikan' : 'Kunci ikan'}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirmSellId === f.id) setConfirmSellId(null);
                            toggleFishLock({ fishId: f.id });
                          }}
                        >
                          {f.locked ? <Lock size={9} /> : <Unlock size={9} />}
                        </button>
                      )}
                      <FishThumb fish={f} isEgg={isEgg} size={32} />
                      <span className="hotbar-label">{f.name}</span>
                      {f.locked ? (
                        <span className="fish-locked-tag">
                          <Lock size={9} /> Kunci
                        </span>
                      ) : confirmSellId === f.id ? (
                        <div className="fish-sell-confirm-row">
                          <button
                            className="fish-sell-mini"
                            title={`Konfirmasi jual ${f.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmSellId(null);
                              if (active) onSelectTool(null);
                              sellStoredFish(f.id);
                            }}
                          >
                            Jual
                          </button>
                          <button
                            className="fish-sell-cancel"
                            title="Batalkan jual"
                            aria-label="Batal jual"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmSellId(null);
                            }}
                          >
                            <X size={9} />
                          </button>
                        </div>
                      ) : (
                        <button
                          className="fish-sell-mini"
                          title={`Jual ${f.name} (${sellVal.coins.toLocaleString('id-ID')} Koin)`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmSellId(f.id);
                          }}
                        >
                          <Coins size={9} /> {formatCompactId(sellVal.coins)}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          )}

          {tab === 'codex' && (
            <div className="hotbar-strip">
              {collectionLog.map((key) => {
                const [rarityRaw, tail, pattern] = key.split(':');
                const rarity = (rarityRaw as Rarity) || 'common';
                return (
                  <div
                    key={key}
                    className="codex-chip"
                    style={{
                      background: RARITY_BG[rarity],
                      borderColor: RARITY_BORDER[rarity],
                    }}
                  >
                    <span className="codex-rarity">{RARITY_LABELS[rarity] ?? rarityRaw}</span>
                    <span className="codex-sub">
                      {TAIL_LABELS[tail as keyof typeof TAIL_LABELS] ?? tail} •{' '}
                      {PATTERN_LABELS[pattern as keyof typeof PATTERN_LABELS] ?? pattern}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
