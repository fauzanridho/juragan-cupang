import React, { useCallback, useEffect, useState } from 'react';
import {
  CARE_COSTS,
  DECOR_CATALOG,
  getBreedCost,
  getNextSlotCost,
  getRerollCost,
  MARKET_TAX_RATE,
  MAX_BREED_COUNT,
  MAX_SLOTS,
  MUTATION_LABELS,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_LABELS,
  RARITY_ORDER,
  TAIL_LABELS,
  UPGRADE_COSTS,
  WEATHER_CATALOG,
} from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import {
  RefreshCw,
  X,
  Egg,
  Wrench,
  Heart,
  ArrowLeftRight,
  Coins,
  Sparkles,
  Check,
  LayoutGrid,
  Leaf,
  TreePine,
  Mountain,
  Users,
  Tag,
} from 'lucide-react';
import { getMarketPriceBand } from '../engine/economy';
import {
  cancelLiveMarketListing,
  createLiveMarketListing,
  fetchLiveMarketListings,
  purchaseLiveMarketListing,
} from '../services/cloudService';
import { LiveMarketListing, Rarity } from '../types/game';
import { FishThumb } from './FishThumb';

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
          <h2><Egg size={19} color="#235789" /> Toko Telur & Ikan</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mini-muted">{mm}:{ss}</span>
            <button className="btn compact" title="Acak Ulang Stok" onClick={rerollShop}>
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
                    <img src="/assets/icon_egg.png" alt={ev.label} className="shop-art-img" />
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
                    <img src="/assets/icon_egg.png" alt="Telur" className="shop-art-img" />
                  ) : (
                    <FishThumb fish={item.fishPreview!} size={46} />
                  )}
                </div>
                <div className="slot-info">
                  <div className="slot-name">{item.kind === 'egg' ? 'Telur Acak' : item.fishPreview!.name}</div>
                  <div className="slot-meta">
                    {item.kind === 'egg'
                      ? '30d • Common–Mythic'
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
  const buyDecor = useGameStore((s) => s.buyDecor);

  const nextSlotCost = getNextSlotCost(unlockedSlots);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Wrench size={19} color="#9c590c" /> Toko Alat & Pakan</h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
        </div>

        <div className="section-label">Pakan & Obat (Masuk Tas)</div>
        <div className="slot-grid equip-grid">
          <div className="slot-card">
            <div className="slot-visual">
              <img src="/assets/icon_pellet.png" alt="Pelet" className="shop-art-img" />
              {inventory.pellet > 0 && <span className="qty-badge">×{inventory.pellet}</span>}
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
              <img src="/assets/icon_jentik.png" alt="Jentik" className="shop-art-img" />
              {inventory.jentik > 0 && <span className="qty-badge">×{inventory.jentik}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">Jentik</div>
              <div className="slot-meta">2× tumbuh</div>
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
              <img src="/assets/icon_ketapang.png" alt="Ketapang" className="shop-art-img" />
              {inventory.ketapang > 0 && <span className="qty-badge">×{inventory.ketapang}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">Ketapang</div>
              <div className="slot-meta">1,5× • 5m</div>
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

        <div className="section-label">Alat & Slot Rak</div>
        <div className="slot-grid">
          <div className="slot-card">
            <div className="slot-visual">
              <span className="icon-badge amber">
                <LayoutGrid size={20} color="#78350f" />
              </span>
            </div>
            <div className="slot-info">
              <div className="slot-name">Slot #{unlockedSlots + 1}</div>
              <div className="slot-meta">{unlockedSlots}/{MAX_SLOTS} toples</div>
            </div>
            <button className="btn compact amber full" disabled={unlockedSlots >= MAX_SLOTS} onClick={buyNextSlot}>
              {unlockedSlots >= MAX_SLOTS ? <Check size={14} /> : <CoinPrice value={nextSlotCost} />}
            </button>
          </div>
          <div className="slot-card">
            <div className="slot-visual">
              <img src="/assets/icon_mirror.png" alt="Cermin" className="shop-art-img" />
            </div>
            <div className="slot-info">
              <div className="slot-name">Cermin</div>
              <div className="slot-meta">Flaring 1,5×</div>
            </div>
            <button className="btn compact emerald full" disabled={tankUpgrades.mirror} onClick={() => buyUpgrade('mirror')}>
              {tankUpgrades.mirror ? <Check size={14} /> : <CoinPrice value={UPGRADE_COSTS.mirror} />}
            </button>
          </div>
          <div className="slot-card">
            <div className="slot-visual">
              <img src="/assets/icon_filter.png" alt="Filter" className="shop-art-img" />
              {inventory.filter > 0 && <span className="qty-badge">×{inventory.filter}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">Filter</div>
              <div className="slot-meta">Air awet +60%</div>
            </div>
            <button className="btn compact emerald full" onClick={() => buyUpgrade('filter')}>
              <CoinPrice value={UPGRADE_COSTS.filter} />
            </button>
          </div>
          <div className="slot-card">
            <div className="slot-visual">
              <img src="/assets/icon_led.png" alt="Lampu LED" className="shop-art-img" />
              {inventory.ledLight > 0 && <span className="qty-badge">×{inventory.ledLight}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">Lampu LED</div>
              <div className="slot-meta">Bonus 1,25×</div>
            </div>
            <button className="btn compact emerald full" onClick={() => buyUpgrade('ledLight')}>
              <CoinPrice value={UPGRADE_COSTS.ledLight} />
            </button>
          </div>
        </div>

        <div className="section-label">Dekorasi Toples (Masuk Tas)</div>
        <div className="slot-grid">
          <div className="slot-card">
            <div className="slot-visual">
              <span className="icon-badge" style={{ background: '#dcfce7' }}>
                <Leaf size={20} color="#15803d" />
              </span>
              {inventory.anubias > 0 && <span className="qty-badge">×{inventory.anubias}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">{DECOR_CATALOG.anubias.label}</div>
              <div className="slot-meta">{DECOR_CATALOG.anubias.shortEffect}</div>
            </div>
            <button className="btn compact emerald full" onClick={() => buyDecor('anubias')}>
              <CoinPrice value={DECOR_CATALOG.anubias.cost} />
            </button>
          </div>

          <div className="slot-card">
            <div className="slot-visual">
              <span className="icon-badge amber">
                <TreePine size={20} color="#7c4a21" />
              </span>
              {inventory.rasamala > 0 && <span className="qty-badge">×{inventory.rasamala}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">{DECOR_CATALOG.rasamala.label}</div>
              <div className="slot-meta">{DECOR_CATALOG.rasamala.shortEffect}</div>
            </div>
            <button className="btn compact emerald full" onClick={() => buyDecor('rasamala')}>
              <CoinPrice value={DECOR_CATALOG.rasamala.cost} />
            </button>
          </div>

          <div className="slot-card">
            <div className="slot-visual">
              <span className="icon-badge" style={{ background: '#e7e5e4' }}>
                <Mountain size={20} color="#573d36" />
              </span>
              {inventory.lava_rock > 0 && <span className="qty-badge">×{inventory.lava_rock}</span>}
            </div>
            <div className="slot-info">
              <div className="slot-name">{DECOR_CATALOG.lava_rock.label}</div>
              <div className="slot-meta">{DECOR_CATALOG.lava_rock.shortEffect}</div>
            </div>
            <button className="btn compact emerald full" onClick={() => buyDecor('lava_rock')}>
              <CoinPrice value={DECOR_CATALOG.lava_rock.cost} />
            </button>
          </div>
        </div>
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
      <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><Heart size={19} color="#b8442a" /> Bak Kawin</h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
        </div>

        {eligible.length < 2 ? (
          <div className="mini-muted" style={{ padding: '16px 4px', textAlign: 'center' }}>
            Butuh minimal 2 cupang Dewasa (kawin &lt; 3×) di rak atau tas.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {parentA && parentB && (
              <div className="breed-stage">
                <div
                  className="breed-parent-card"
                  style={{
                    background: RARITY_BG[parentA.fish.rarity],
                    borderColor: RARITY_BORDER[parentA.fish.rarity],
                  }}
                >
                  <FishThumb fish={parentA.fish} size={44} />
                  <div className="slot-name">{parentA.fish.name}</div>
                  <div className="slot-meta">G{parentA.fish.generation} • {parentA.fish.breedCount}/3</div>
                </div>
                <span className="breed-heart-badge">
                  <Heart size={16} color="#fffaf0" fill="#fffaf0" />
                </span>
                <div
                  className="breed-parent-card"
                  style={{
                    background: RARITY_BG[parentB.fish.rarity],
                    borderColor: RARITY_BORDER[parentB.fish.rarity],
                  }}
                >
                  <FishThumb fish={parentB.fish} size={44} />
                  <div className="slot-name">{parentB.fish.name}</div>
                  <div className="slot-meta">G{parentB.fish.generation} • {parentB.fish.breedCount}/3</div>
                </div>
              </div>
            )}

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
              <Heart size={14} /> Kawinkan • <CoinPrice value={cost} size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const MarketModal: React.FC<ModalProps> = ({ onClose }) => {
  const listings = useGameStore((s) => s.marketListings).filter((m) => m.status === 'active');
  const jars = useGameStore((s) => s.jars);
  const pearls = useGameStore((s) => s.pearls);
  const session = useGameStore((s) => s.session);
  const buyMarketListing = useGameStore((s) => s.buyMarketListing);
  const cancelMarketListing = useGameStore((s) => s.cancelMarketListing);
  const receiveLiveMarketFish = useGameStore((s) => s.receiveLiveMarketFish);
  const removeJarFishForLiveListing = useGameStore((s) => s.removeJarFishForLiveListing);
  const returnFishToStorage = useGameStore((s) => s.returnFishToStorage);
  const showToast = useGameStore((s) => s.showToast);

  const [tab, setTab] = useState<'live' | 'npc'>('live');
  const [liveItems, setLiveItems] = useState<LiveMarketListing[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);
  const [sellJarId, setSellJarId] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [busy, setBusy] = useState(false);

  const sellableJars = jars.filter(
    (j) => j.fish && !j.fish.isListed && !j.fish.isEggPending && !(j.fish.hatchesAt && j.fish.hatchesAt > Date.now())
  );

  const loadLive = useCallback(async () => {
    setLoadingLive(true);
    const rows = await fetchLiveMarketListings();
    setLiveItems(rows);
    setLoadingLive(false);
  }, []);

  useEffect(() => {
    if (tab === 'live') loadLive();
  }, [tab, loadLive]);

  useEffect(() => {
    if (!sellJarId && sellableJars.length > 0) {
      setSellJarId(sellableJars[0].id);
    }
  }, [sellableJars, sellJarId]);

  const selectedSellJar = sellableJars.find((j) => j.id === sellJarId);
  const selectedBand = selectedSellJar?.fish ? getMarketPriceBand(selectedSellJar.fish) : null;

  const handleCreateLiveListing = async () => {
    if (!session || !selectedSellJar?.fish || !selectedBand) return;
    const price = Math.round(Number(sellPrice || selectedBand.fair));
    if (price < selectedBand.min || price > selectedBand.max) {
      showToast(`Harga harus di rentang ${selectedBand.min}–${selectedBand.max} Mutiara.`, 'warn');
      return;
    }
    setBusy(true);
    const fishCopy = { ...selectedSellJar.fish };
    const res = await createLiveMarketListing(session.id, session.username, fishCopy, price);
    if (!res.ok) {
      showToast(`Gagal pasang ke Pasar Live: ${res.error}`, 'warn');
    } else {
      removeJarFishForLiveListing(selectedSellJar.id);
      setSellPrice('');
      showToast(`${fishCopy.name} dipasang di Pasar Live seharga ${price} Mutiara!`, 'success');
      await loadLive();
    }
    setBusy(false);
  };

  const handleBuyLive = async (item: LiveMarketListing) => {
    if (pearls < item.price_pearls) {
      showToast('Mutiara tidak cukup.', 'warn');
      return;
    }
    setBusy(true);
    const res = await purchaseLiveMarketListing(item.id);
    if (!res.ok || !res.fish) {
      showToast(res.error || 'Gagal membeli ikan.', 'warn');
    } else {
      receiveLiveMarketFish(res.fish, item.price_pearls);
      await loadLive();
    }
    setBusy(false);
  };

  const handleCancelLive = async (item: LiveMarketListing) => {
    setBusy(true);
    const res = await cancelLiveMarketListing(item.id);
    if (!res.ok) {
      showToast(`Gagal membatalkan: ${res.error}`, 'warn');
    } else {
      returnFishToStorage(item.fish_json);
      showToast(`${item.fish_json.name} ditarik dari Pasar Live dan masuk ke Tas.`, 'info');
      await loadLive();
    }
    setBusy(false);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2><ArrowLeftRight size={19} color="#235789" /> Pasar Mutiara</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mini-muted">Pajak {Math.round(MARKET_TAX_RATE * 100)}%</span>
            <button className="btn-ico" aria-label="Tutup" onClick={onClose}><X size={15} /></button>
          </div>
        </div>

        <div className="tab-row">
          <button
            className={`tab-btn ${tab === 'live' ? 'active' : ''}`}
            onClick={() => setTab('live')}
          >
            <Users size={13} /> Pasar Live Pemain ({liveItems.length})
          </button>
          <button
            className={`tab-btn ${tab === 'npc' ? 'active' : ''}`}
            onClick={() => setTab('npc')}
          >
            <ArrowLeftRight size={13} /> Pasar Cepat NPC ({listings.length})
          </button>
        </div>

        {tab === 'live' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="admin-card">
              <div className="admin-row" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 800, fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Tag size={13} color="#235789" /> Jual Ikan ke Pemain Lain
                </span>
                <button className="btn compact" disabled={loadingLive} onClick={loadLive}>
                  <RefreshCw size={12} /> Segarkan
                </button>
              </div>
              {sellableJars.length === 0 ? (
                <div className="mini-muted">Tidak ada ikan siap jual di rak.</div>
              ) : (
                <div className="admin-row">
                  <select
                    className="select-input"
                    value={sellJarId}
                    onChange={(e) => setSellJarId(e.target.value)}
                  >
                    {sellableJars.map((j) => (
                      <option key={j.id} value={j.id}>
                        #{j.slotIndex + 1} {j.fish!.name} ({RARITY_LABELS[j.fish!.rarity]})
                      </option>
                    ))}
                  </select>
                  <input
                    className="number-input"
                    style={{ maxWidth: 110 }}
                    type="number"
                    min={selectedBand?.min ?? 1}
                    max={selectedBand?.max ?? 999}
                    placeholder={selectedBand ? `${selectedBand.min}–${selectedBand.max}` : 'Mutiara'}
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                  />
                  <button
                    className="btn compact emerald"
                    disabled={busy || !session}
                    onClick={handleCreateLiveListing}
                  >
                    Pasang
                  </button>
                </div>
              )}
            </div>

            {liveItems.length === 0 ? (
              <div className="mini-muted" style={{ padding: '14px 4px', textAlign: 'center' }}>
                Belum ada cupang di Pasar Live pemain. Pasang ikan pertamamu atau cek tab Pasar Cepat NPC!
              </div>
            ) : (
              <div className="slot-grid">
                {liveItems.map((m) => {
                  const f = m.fish_json;
                  const isOwn = session?.id === m.seller_id;
                  return (
                    <div
                      className="slot-card"
                      key={m.id}
                      style={{
                        background: RARITY_BG[f.rarity],
                        borderColor: RARITY_BORDER[f.rarity],
                      }}
                    >
                      <div className="slot-visual">
                        <FishThumb fish={f} size={46} />
                      </div>
                      <div className="slot-info">
                        <div className="slot-name">{f.name}</div>
                        <div className="slot-meta">
                          {m.seller_name} • {TAIL_LABELS[f.tail]}
                        </div>
                        <div className="slot-meta">
                          {MUTATION_LABELS[f.mutation]} • G{f.generation}
                        </div>
                      </div>
                      {isOwn ? (
                        <button
                          className="btn compact danger full"
                          disabled={busy}
                          onClick={() => handleCancelLive(m)}
                        >
                          <X size={13} /> Tarik (<PearlPrice value={m.price_pearls} />)
                        </button>
                      ) : (
                        <button
                          className="btn compact primary full"
                          disabled={busy}
                          onClick={() => handleBuyLive(m)}
                        >
                          <PearlPrice value={m.price_pearls} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'npc' && (
          listings.length === 0 ? (
            <div className="mini-muted" style={{ padding: '16px 4px', textAlign: 'center' }}>
              Belum ada cupang dijual di Pasar NPC.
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
                    <FishThumb fish={m.fish} size={46} />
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
          )
        )}
      </div>
    </div>
  );
};
