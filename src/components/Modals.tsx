import React, { useState } from 'react';
import {
  CARE_COSTS,
  getBreedCost,
  getNextSlotCost,
  getRerollCost,
  MARKET_TAX_RATE,
  MAX_BREED_COUNT,
  MAX_SLOTS,
  MUTATION_LABELS,
  PATTERN_LABELS,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_COLORS,
  RARITY_LABELS,
  RARITY_ORDER,
  STAGE_LABELS,
  TAIL_LABELS,
  UPGRADE_COSTS,
  WEATHER_CATALOG,
} from '../data/catalog';
import { getFishSellValue } from '../engine/economy';
import { useGameStore } from '../store/useGameStore';
import {
  RefreshCw,
  X,
  Egg,
  Wrench,
  Backpack,
  Heart,
  ArrowLeftRight,
  Bug,
  Coins,
  Sparkles,
  BookOpen,
  Plus,
  Check,
  ShoppingBag,
  Wind,
  Lightbulb,
} from 'lucide-react';
import { Rarity } from '../types/game';

interface ModalProps {
  onClose: () => void;
}

const CoinPrice: React.FC<{ value: number; size?: number }> = ({ value, size = 12 }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
    <Coins size={size} />
    {value.toLocaleString('id-ID')}
  </span>
);

const PearlPrice: React.FC<{ value: number; size?: number }> = ({ value, size = 12 }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
    <Sparkles size={size} />
    {value.toLocaleString('id-ID')}
  </span>
);

/** Toko khusus Telur & Ikan */
export const FishShopModal: React.FC<ModalProps> = ({ onClose }) => {
  const shopStock = useGameStore((s) => s.shopStock);
  const shopRestockAt = useGameStore((s) => s.shopRestockAt);
  const rerollCountThisHour = useGameStore((s) => s.rerollCountThisHour);
  const globalEvent = useGameStore((s) => s.globalEvent);
  const buyShopItem = useGameStore((s) => s.buyShopItem);
  const buyEventShopItem = useGameStore((s) => s.buyEventShopItem);
  const rerollShop = useGameStore((s) => s.rerollShop);
  const activeEventEggs = globalEvent.eventShopItems.filter((e) => e.active);

  const remainSec = Math.max(0, Math.ceil((shopRestockAt - Date.now()) / 1000));
  const mm = Math.floor(remainSec / 60);
  const ss = String(remainSec % 60).padStart(2, '0');
  const rerollCost = getRerollCost(rerollCountThisHour);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Egg size={19} color="#235789" /> Telur & Ikan</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mini-muted">{mm}:{ss}</span>
            <button className="btn compact" title="Reroll Stok" onClick={rerollShop}>
              <RefreshCw size={13} /> <CoinPrice value={rerollCost} />
            </button>
            <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
          </div>
        </div>

        {activeEventEggs.length > 0 && (
          <>
            <div className="section-label" style={{ marginTop: 0, color: '#6d28d9' }}>
              Telur Event Spesial
            </div>
            <div className="slot-grid" style={{ marginBottom: 12 }}>
              {activeEventEggs.map((ev) => (
                <div
                  className="slot-card"
                  key={ev.id}
                  style={{
                    background: RARITY_BG[ev.guaranteedRarity],
                    borderColor: RARITY_BORDER[ev.guaranteedRarity],
                  }}
                >
                  <div className="slot-visual">
                    <img src="/assets/icon_egg.png" alt={ev.label} style={{ width: 42, height: 42, objectFit: 'contain' }} />
                    <span className="qty-badge" style={{ background: '#ede9fe', color: '#5b21b6' }}>Event</span>
                  </div>
                  <div className="slot-info">
                    <div className="slot-name">{ev.label}</div>
                    <div className="slot-meta">
                      Pasti {RARITY_LABELS[ev.guaranteedRarity]}
                      {ev.forcedMutation ? ` • ${MUTATION_LABELS[ev.forcedMutation]}` : ''}
                    </div>
                  </div>
                  <button
                    className="btn compact amber full"
                    onClick={() => buyEventShopItem(ev.id)}
                  >
                    <CoinPrice value={ev.costCoins} />
                  </button>
                </div>
              ))}
            </div>
            <div className="section-label">Stok Harian</div>
          </>
        )}

        <div className="slot-grid">
          {shopStock.map((item) => {
            const rarity: Rarity = item.kind === 'egg' ? 'rare' : item.fishPreview!.rarity;
            return (
              <div
                className="slot-card"
                key={item.id}
                style={{
                  background: RARITY_BG[rarity],
                  borderColor: RARITY_BORDER[rarity],
                  opacity: item.sold ? 0.55 : 1,
                }}
              >
                <div className="slot-visual">
                  {item.kind === 'egg' ? (
                    <img src="/assets/icon_egg.png" alt="Telur" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                  ) : (
                    <span
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: '50%',
                        background: `radial-gradient(circle at 35% 35%, ${item.fishPreview!.accentColor}, ${item.fishPreview!.primaryColor})`,
                        border: '2.5px solid #3c281b',
                        boxShadow: '0 3px 0 rgba(43,30,22,0.2)',
                      }}
                    />
                  )}
                </div>
                <div className="slot-info">
                  <div className="slot-name">{item.kind === 'egg' ? 'Telur Acak' : item.fishPreview!.name}</div>
                  <div className="slot-meta">
                    {item.kind === 'egg'
                      ? '30d • C–M'
                      : `${RARITY_LABELS[rarity]} • ${TAIL_LABELS[item.fishPreview!.tail]}`}
                  </div>
                </div>
                <button
                  className="btn compact primary full"
                  disabled={item.sold}
                  onClick={() => buyShopItem(item.id)}
                >
                  {item.sold ? <Check size={14} /> : <CoinPrice value={item.costCoins} />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/** Toko khusus Pakan, Perlengkapan, Slot & Upgrade Rak */
export const EquipShopModal: React.FC<ModalProps> = ({ onClose }) => {
  const tankUpgrades = useGameStore((s) => s.tankUpgrades);
  const inventory = useGameStore((s) => s.inventory);
  const unlockedSlots = useGameStore((s) => s.unlockedSlots);
  const buyConsumable = useGameStore((s) => s.buyConsumable);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);
  const buyNextSlot = useGameStore((s) => s.buyNextSlot);

  const nextSlotCost = getNextSlotCost(unlockedSlots);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Wrench size={19} color="#9c590c" /> Alat & Pakan</h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
        </div>

        <div className="section-label">Pakan & Obat (Tas)</div>
        <div className="slot-grid equip-grid">
          <div className="slot-card">
            <div className="slot-visual">
              <img src="/assets/icon_pellet.png" alt="Pelet" style={{ width: 38, height: 38, objectFit: 'contain' }} />
              <span className="qty-badge">×{inventory.pellet}</span>
            </div>
            <div className="slot-info">
              <div className="slot-name">Pelet</div>
              <div className="slot-meta">+40% kenyang</div>
            </div>
            <div className="slot-actions">
              <button className="btn compact primary" onClick={() => buyConsumable('pellet', 1)}>
                +1 <CoinPrice value={CARE_COSTS.pellet} />
              </button>
              <button className="btn compact" onClick={() => buyConsumable('pellet', 5)}>
                +5 <CoinPrice value={CARE_COSTS.pellet * 5} />
              </button>
            </div>
          </div>

          <div className="slot-card">
            <div className="slot-visual">
              <span className="icon-badge amber"><Bug size={22} color="#78350f" /></span>
              <span className="qty-badge">×{inventory.jentik}</span>
            </div>
            <div className="slot-info">
              <div className="slot-name">Jentik</div>
              <div className="slot-meta">2x tumbuh</div>
            </div>
            <div className="slot-actions">
              <button className="btn compact primary" onClick={() => buyConsumable('jentik', 1)}>
                +1 <CoinPrice value={CARE_COSTS.jentik} />
              </button>
              <button className="btn compact" onClick={() => buyConsumable('jentik', 3)}>
                +3 <CoinPrice value={CARE_COSTS.jentik * 3} />
              </button>
            </div>
          </div>

          <div className="slot-card">
            <div className="slot-visual">
              <img src="/assets/icon_ketapang.png" alt="Ketapang" style={{ width: 38, height: 38, objectFit: 'contain' }} />
              <span className="qty-badge">×{inventory.ketapang}</span>
            </div>
            <div className="slot-info">
              <div className="slot-name">Ketapang</div>
              <div className="slot-meta">1.5x • 5m</div>
            </div>
            <div className="slot-actions">
              <button className="btn compact primary" onClick={() => buyConsumable('ketapang', 1)}>
                +1 <CoinPrice value={CARE_COSTS.ketapang} />
              </button>
              <button className="btn compact" onClick={() => buyConsumable('ketapang', 3)}>
                +3 <CoinPrice value={CARE_COSTS.ketapang * 3} />
              </button>
            </div>
          </div>
        </div>

        <div className="section-label">Alat & Slot (Masuk Tas)</div>
        <div className="slot-grid">
          <div className="slot-card">
            <div className="slot-info">
              <div className="slot-name">Slot #{unlockedSlots + 1}</div>
              <div className="slot-meta">{unlockedSlots}/{MAX_SLOTS}</div>
            </div>
            <button className="btn compact amber full" disabled={unlockedSlots >= MAX_SLOTS} onClick={buyNextSlot}>
              {unlockedSlots >= MAX_SLOTS ? <Check size={14} /> : <CoinPrice value={nextSlotCost} />}
            </button>
          </div>
          <div className="slot-card">
            <div className="slot-info">
              <div className="slot-name">Cermin</div>
              <div className="slot-meta">Alat Tas • 1.5x</div>
            </div>
            <button className="btn compact emerald full" disabled={tankUpgrades.mirror} onClick={() => buyUpgrade('mirror')}>
              {tankUpgrades.mirror ? <Check size={14} /> : <CoinPrice value={UPGRADE_COSTS.mirror} />}
            </button>
          </div>
          <div className="slot-card">
            <div className="slot-visual">
              <span className="icon-badge" style={{ background: '#ccfbf1' }}>
                <Wind size={20} color="#0f766e" />
              </span>
              {inventory.filter > 0 && <span className="qty-badge">×{inventory.filter}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">Filter</div>
              <div className="slot-meta">Per toples • +60% air</div>
            </div>
            <button className="btn compact emerald full" onClick={() => buyUpgrade('filter')}>
              <CoinPrice value={UPGRADE_COSTS.filter} />
            </button>
          </div>
          <div className="slot-card">
            <div className="slot-visual">
              <span className="icon-badge" style={{ background: '#fef3c7' }}>
                <Lightbulb size={20} color="#b45309" />
              </span>
              {inventory.ledLight > 0 && <span className="qty-badge">×{inventory.ledLight}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">Lampu LED</div>
              <div className="slot-meta">Per toples • 1.25x</div>
            </div>
            <button className="btn compact emerald full" onClick={() => buyUpgrade('ledLight')}>
              <CoinPrice value={UPGRADE_COSTS.ledLight} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface BagModalProps extends ModalProps {
  onOpenEquipShop: () => void;
}

/** Tas Penyimpanan (Grid visual berbasis rarity) */
export const BagModal: React.FC<BagModalProps> = ({ onClose, onOpenEquipShop }) => {
  const [tab, setTab] = useState<'fish' | 'items' | 'codex'>('fish');
  const storedFish = useGameStore((s) => s.storedFish);
  const inventory = useGameStore((s) => s.inventory);
  const jars = useGameStore((s) => s.jars);
  const collectionLog = useGameStore((s) => s.collectionLog);
  const placeFishFromStorage = useGameStore((s) => s.placeFishFromStorage);
  const sellStoredFish = useGameStore((s) => s.sellStoredFish);

  const hasEmptyJar = jars.some((j) => !j.fish);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Backpack size={19} color="#1e6b52" /> Tas</h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
        </div>

        <div className="tab-row">
          <button className={`tab-btn ${tab === 'fish' ? 'active' : ''}`} onClick={() => setTab('fish')}>
            Ikan ({storedFish.length})
          </button>
          <button className={`tab-btn ${tab === 'items' ? 'active' : ''}`} onClick={() => setTab('items')}>
            Item
          </button>
          <button className={`tab-btn ${tab === 'codex' ? 'active' : ''}`} onClick={() => setTab('codex')}>
            <BookOpen size={13} /> {collectionLog.length} (+{collectionLog.length * 3}%)
          </button>
        </div>

        {tab === 'fish' && (
          storedFish.length === 0 ? (
            <div className="mini-muted" style={{ padding: '16px 4px', textAlign: 'center' }}>
              Tas ikan kosong.
            </div>
          ) : (
            <div className="slot-grid">
              {storedFish.map((f) => {
                const isEgg = Boolean(f.isEggPending || (f.hatchesAt && f.hatchesAt > Date.now()));
                const sellVal = getFishSellValue(f);
                return (
                  <div
                    className="slot-card"
                    key={f.id}
                    style={{
                      background: RARITY_BG[f.rarity],
                      borderColor: RARITY_BORDER[f.rarity],
                    }}
                  >
                    <div className="slot-visual">
                      {isEgg ? (
                        <img src="/assets/icon_egg.png" alt="Telur" style={{ width: 40, height: 40, objectFit: 'contain' }} />
                      ) : (
                        <span
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: '50%',
                            background: `radial-gradient(circle at 35% 35%, ${f.accentColor}, ${f.primaryColor})`,
                            border: '2.5px solid #3c281b',
                          }}
                        />
                      )}
                    </div>
                    <div className="slot-info">
                      <div className="slot-name">{f.name}</div>
                      <div className="slot-meta">
                        {isEgg ? 'Telur' : `${STAGE_LABELS[f.stage]} • G${f.generation}`}
                      </div>
                    </div>
                    <div className="slot-actions">
                      <button
                        className="btn-ico emerald"
                        title={hasEmptyJar ? 'Taruh di Toples' : 'Toples Penuh'}
                        aria-label="Taruh di Toples"
                        disabled={!hasEmptyJar}
                        onClick={() => placeFishFromStorage(f.id)}
                      >
                        <Plus size={15} />
                      </button>
                      <button
                        className="btn compact danger"
                        title={`Jual (${sellVal.coins})`}
                        aria-label="Jual"
                        onClick={() => sellStoredFish(f.id)}
                      >
                        <CoinPrice value={sellVal.coins} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === 'items' && (
          <>
            <div className="slot-grid">
              <div className="slot-card">
                <div className="slot-visual">
                  <img src="/assets/icon_pellet.png" alt="Pelet" style={{ width: 40, height: 40, objectFit: 'contain' }} />
                  <span className="qty-badge">×{inventory.pellet}</span>
                </div>
                <div className="slot-name">Pelet</div>
              </div>
              <div className="slot-card">
                <div className="slot-visual">
                  <span className="icon-badge amber"><Bug size={22} color="#78350f" /></span>
                  <span className="qty-badge">×{inventory.jentik}</span>
                </div>
                <div className="slot-name">Jentik</div>
              </div>
              <div className="slot-card">
                <div className="slot-visual">
                  <img src="/assets/icon_ketapang.png" alt="Ketapang" style={{ width: 40, height: 40, objectFit: 'contain' }} />
                  <span className="qty-badge">×{inventory.ketapang}</span>
                </div>
                <div className="slot-name">Ketapang</div>
              </div>
            </div>
            <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn compact primary" onClick={onOpenEquipShop}>
                <ShoppingBag size={13} /> Alat & Pakan
              </button>
            </div>
          </>
        )}

        {tab === 'codex' && (
          <div className="slot-grid">
            {collectionLog.map((key) => {
              const [rarityRaw, tail, pattern] = key.split(':');
              const rarity = (rarityRaw as Rarity) || 'common';
              return (
                <div
                  className="slot-card"
                  key={key}
                  style={{
                    background: RARITY_BG[rarity],
                    borderColor: RARITY_BORDER[rarity],
                  }}
                >
                  <div className="slot-name" style={{ color: 'var(--ink)' }}>
                    {RARITY_LABELS[rarity] ?? rarityRaw}
                  </div>
                  <div className="slot-meta">
                    {TAIL_LABELS[tail as keyof typeof TAIL_LABELS] ?? tail} • {PATTERN_LABELS[pattern as keyof typeof PATTERN_LABELS] ?? pattern}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const BreedingModal: React.FC<ModalProps> = ({ onClose }) => {
  const jars = useGameStore((s) => s.jars);
  const storedFish = useGameStore((s) => s.storedFish);
  const activeWeather = useGameStore((s) => s.activeWeather);
  const breedPair = useGameStore((s) => s.breedPair);

  const eligible = [
    ...jars
      .filter(
        (j) =>
          j.fish &&
          j.fish.stage === 'adult' &&
          !j.fish.isListed &&
          !j.fish.inMuseum &&
          !j.fish.isEggPending &&
          j.fish.breedCount < MAX_BREED_COUNT
      )
      .map((j) => ({
        ref: `jar:${j.id}`,
        label: `#${j.slotIndex + 1} ${j.fish!.name}`,
        fish: j.fish!,
      })),
    ...storedFish
      .filter(
        (f) =>
          f.stage === 'adult' &&
          !f.isListed &&
          !f.inMuseum &&
          !f.isEggPending &&
          f.breedCount < MAX_BREED_COUNT
      )
      .map((f) => ({
        ref: `bag:${f.id}`,
        label: `[Tas] ${f.name}`,
        fish: f,
      })),
  ];

  const [refA, setRefA] = useState(eligible[0]?.ref ?? '');
  const [refB, setRefB] = useState(eligible[1]?.ref ?? '');

  const parentA = eligible.find((p) => p.ref === refA);
  const parentB = eligible.find((p) => p.ref === refB);
  const cost =
    parentA && parentB ? getBreedCost(parentA.fish.generation, parentB.fish.generation) : 0;

  const weatherMeta = WEATHER_CATALOG[activeWeather.type];
  let previewRarity = '';
  let nextGen = 2;
  if (parentA && parentB && refA !== refB) {
    const idxA = RARITY_ORDER.indexOf(parentA.fish.rarity);
    const idxB = RARITY_ORDER.indexOf(parentB.fish.rarity);
    const minIdx = Math.min(idxA, idxB);
    const maxIdx = Math.min(RARITY_ORDER.length - 1, Math.max(idxA, idxB) + 1);
    previewRarity =
      minIdx === maxIdx
        ? RARITY_LABELS[RARITY_ORDER[minIdx]]
        : `${RARITY_LABELS[RARITY_ORDER[minIdx]]}–${RARITY_LABELS[RARITY_ORDER[maxIdx]]}`;
    nextGen = Math.max(parentA.fish.generation, parentB.fish.generation) + 1;
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Heart size={19} color="#b8442a" /> Kawin</h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
        </div>

        {eligible.length < 2 ? (
          <div className="mini-muted" style={{ padding: '12px 4px', textAlign: 'center' }}>
            Butuh min 2 ikan Dewasa (kawin &lt; 3x) di rak atau tas.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <select className="select-input" value={refA} onChange={(e) => setRefA(e.target.value)}>
              {eligible.map((p) => (
                <option key={p.ref} value={p.ref}>
                  {p.label} ({RARITY_LABELS[p.fish.rarity]}, G{p.fish.generation}, {p.fish.breedCount}/3)
                </option>
              ))}
            </select>
            <select className="select-input" value={refB} onChange={(e) => setRefB(e.target.value)}>
              {eligible.map((p) => (
                <option key={p.ref} value={p.ref}>
                  {p.label} ({RARITY_LABELS[p.fish.rarity]}, G{p.fish.generation}, {p.fish.breedCount}/3)
                </option>
              ))}
            </select>

            {previewRarity && (
              <div className="breed-preview">
                <span>
                  Peluang: <b>{previewRarity}</b> • <b>G{nextGen}</b>
                </span>
                {weatherMeta.mutationBonus > 0 && (
                  <span style={{ color: '#6d28d9' }}>
                    {weatherMeta.label}: +{weatherMeta.mutationBonus}% mutasi
                  </span>
                )}
              </div>
            )}

            <button
              className="btn compact amber full"
              disabled={!refA || !refB || refA === refB}
              onClick={() => {
                if (breedPair(refA, refB)) onClose();
              }}
            >
              <Heart size={14} /> <CoinPrice value={cost} size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const MarketModal: React.FC<ModalProps> = ({ onClose }) => {
  const listings = useGameStore((s) => s.marketListings).filter((m) => m.status === 'active');
  const buyMarketListing = useGameStore((s) => s.buyMarketListing);
  const cancelMarketListing = useGameStore((s) => s.cancelMarketListing);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><ArrowLeftRight size={19} color="#235789" /> Pasar</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mini-muted">Pajak {Math.round(MARKET_TAX_RATE * 100)}%</span>
            <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
          </div>
        </div>

        {listings.length === 0 ? (
          <div className="mini-muted" style={{ padding: '12px 4px', textAlign: 'center' }}>
            Belum ada listing.
          </div>
        ) : (
          <div className="slot-grid">
            {listings.map((m) => (
              <div
                className="slot-card"
                key={m.id}
                style={{
                  background: RARITY_BG[m.fish.rarity],
                  borderColor: RARITY_BORDER[m.fish.rarity],
                }}
              >
                <div className="slot-visual">
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: `radial-gradient(circle at 35% 35%, ${m.fish.accentColor}, ${m.fish.primaryColor})`,
                      border: '2.5px solid #3c281b',
                    }}
                  />
                </div>
                <div className="slot-info">
                  <div className="slot-name">{m.fish.name}</div>
                  <div className="slot-meta">
                    {m.sellerName} • {TAIL_LABELS[m.fish.tail]}
                  </div>
                  <div className="slot-meta">
                    {MUTATION_LABELS[m.fish.mutation]} • {m.fish.breedCount}/{MAX_BREED_COUNT}
                  </div>
                </div>
                {m.isOwnListing ? (
                  <button className="btn compact danger full" onClick={() => cancelMarketListing(m.id)}>
                    <X size={13} /> <PearlPrice value={m.pricePearls} />
                  </button>
                ) : (
                  <button className="btn compact primary full" onClick={() => buyMarketListing(m.id)}>
                    <PearlPrice value={m.pricePearls} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
