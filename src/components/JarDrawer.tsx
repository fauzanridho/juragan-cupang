import React, { useEffect, useState } from 'react';
import {
  DECOR_CATALOG,
  MAX_BREED_COUNT,
  MUTATION_LABELS,
  PATTERN_LABELS,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_COLORS,
  RARITY_LABELS,
  STAGE_LABELS,
  TAIL_LABELS,
} from '../data/catalog';
import {
  getFishIncomePerSec,
  getFishSellValue,
  getMarketPriceBand,
} from '../engine/economy';
import { useGameStore } from '../store/useGameStore';
import { formatCompactId, formatRateId } from '../utils/format';
import { FishThumb } from './FishThumb';
import { FishCardModal } from './FishCardModal';
import {
  X,
  Droplet,
  Tag,
  Egg,
  Coins,
  Sparkles,
  Check,
  Archive,
  Utensils,
  Wind,
  Lightbulb,
  Pencil,
  Share2,
  Lock,
  Unlock,
} from 'lucide-react';

function fmtTime(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

interface JarDrawerProps {
  onOpenFishShop: () => void;
}

/** HUD Status Toples (terpisah dari Tas/Item — khusus info status ikan, rename, & aksi ikan) */
export const JarDrawer: React.FC<JarDrawerProps> = ({ onOpenFishShop }) => {
  const selectedJarId = useGameStore((s) => s.selectedJarId);
  const jars = useGameStore((s) => s.jars);
  const tankUpgrades = useGameStore((s) => s.tankUpgrades);
  const collectionCount = useGameStore((s) => s.collectionLog.length);
  const activeWeather = useGameStore((s) => s.activeWeather);
  const globalEvent = useGameStore((s) => s.globalEvent);
  const shopLevel = useGameStore((s) => s.shopLevel ?? 1);
  const selectJar = useGameStore((s) => s.selectJar);
  const sellFish = useGameStore((s) => s.sellFish);
  const toggleFishLock = useGameStore((s) => s.toggleFishLock);
  const storeFish = useGameStore((s) => s.storeFish);
  const listFishOnMarket = useGameStore((s) => s.listFishOnMarket);
  const harvestJar = useGameStore((s) => s.harvestJar);
  const removeJarEquip = useGameStore((s) => s.removeJarEquip);
  const removeJarDecor = useGameStore((s) => s.removeJarDecor);
  const renameFish = useGameStore((s) => s.renameFish);

  const jar = jars.find((j) => j.id === selectedJarId);
  const [listPrice, setListPrice] = useState<string>('');
  const [showMarketInput, setShowMarketInput] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [confirmSell, setConfirmSell] = useState(false);
  const [showFishCard, setShowFishCard] = useState(false);

  useEffect(() => {
    setEditingName(false);
    setShowMarketInput(false);
    setConfirmSell(false);
  }, [selectedJarId]);

  useEffect(() => {
    if (!confirmSell) return;
    const t = setTimeout(() => setConfirmSell(false), 10000);
    return () => clearTimeout(t);
  }, [confirmSell]);

  if (!jar) return null;

  const fish = jar.fish;
  const now = Date.now();
  const isEgg = Boolean(fish?.isEggPending || (fish?.hatchesAt && fish.hatchesAt > now));
  const isKetapangActive = now < jar.ketapangUntil;
  const isFlareActive = now < jar.flareUntil;
  const rate = getFishIncomePerSec(
    jar,
    fish,
    tankUpgrades,
    collectionCount,
    now,
    activeWeather.type,
    globalEvent.eventActive ? globalEvent.eventIncomeMult : 1,
    shopLevel
  );
  const sellVal = fish ? getFishSellValue(fish) : null;
  const band = fish ? getMarketPriceBand(fish) : null;

  const commitRename = () => {
    if (nameDraft.trim()) {
      renameFish(jar.id, nameDraft);
    }
    setEditingName(false);
  };

  return (
    <section
      className="status-hud"
      style={fish && !isEgg ? { borderColor: RARITY_BORDER[fish.rarity] } : undefined}
      aria-label="Status Toples"
    >
      <div className="status-hud-main">
        <div className="drawer-title-group">
          {fish ? (
            <span
              className="rarity-slot sm"
              style={{
                background: RARITY_BG[fish.rarity],
                borderColor: RARITY_BORDER[fish.rarity],
              }}
            >
              <FishThumb fish={fish} isEgg={isEgg} size={28} />
            </span>
          ) : (
            <span className="rarity-slot sm" style={{ background: 'var(--paper-warm)' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 800 }}>#{jar.slotIndex + 1}</span>
            </span>
          )}

          <div>
            <div className="drawer-name-line">
              {fish && editingName ? (
                <span className="rename-inline">
                  <input
                    className="number-input rename-input"
                    value={nameDraft}
                    maxLength={18}
                    autoFocus
                    onChange={(e) => setNameDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                  />
                  <button className="btn-ico xs emerald" title="Simpan nama" onClick={commitRename}>
                    <Check size={12} />
                  </button>
                </span>
              ) : (
                <>
                  <span>{fish ? fish.name : `Toples #${jar.slotIndex + 1} Kosong`}</span>
                  {fish && !isEgg && (
                    <button
                      className="rename-btn"
                      title="Ganti nama ikan"
                      aria-label="Ganti nama ikan"
                      onClick={() => {
                        setNameDraft(fish.name);
                        setEditingName(true);
                      }}
                    >
                      <Pencil size={11} />
                    </button>
                  )}
                </>
              )}
              {fish && (
                <span className="rarity-pill" style={{ background: RARITY_COLORS[fish.rarity] }}>
                  {RARITY_LABELS[fish.rarity]}
                </span>
              )}
              {fish && !isEgg && <span className="drawer-rate">+{formatRateId(rate)}/s</span>}
            </div>
            {fish ? (
              isEgg ? (
                <div className="drawer-submeta">
                  Menetas dalam <b>{Math.ceil(((fish.hatchesAt ?? now) - now) / 1000)}s</b>
                </div>
              ) : (
                <div className="drawer-submeta">
                  {STAGE_LABELS[fish.stage]} {Math.floor(fish.growthProgress)}% • {TAIL_LABELS[fish.tail]} • {PATTERN_LABELS[fish.pattern]}
                  {fish.mutation !== 'normal' ? ` • ${MUTATION_LABELS[fish.mutation]}` : ''} • G{fish.generation} • ♥{fish.breedCount}/{MAX_BREED_COUNT}
                </div>
              )
            ) : (
              <div className="drawer-submeta">Geser atau pilih ikan dari Tas di bawah.</div>
            )}
          </div>
        </div>

        {/* Status bars, active buffs & per-jar equipment (tetap tampil walau toples kosong) */}
        {((fish && !isEgg) || jar.hasFilter || jar.hasLed || (jar.decor && jar.decor !== 'none')) && (
          <div className="status-meters">
            {fish && !isEgg && (
              <>
                <div
                  className={`meter-pill ${jar.water < 35 ? 'low' : ''}`}
                  title={`Kualitas Air: ${Math.round(jar.water)}%`}
                >
                  <Droplet size={12} color={jar.water < 35 ? '#dc2626' : '#235789'} />
                  <div className="meter-track">
                    <span
                      style={{
                        width: `${jar.water}%`,
                        background: jar.water < 35 ? '#dc2626' : '#235789',
                      }}
                    />
                  </div>
                  <span>{Math.round(jar.water)}%</span>
                </div>
                <div
                  className={`meter-pill ${jar.hunger < 25 ? 'low' : ''}`}
                  title={`Kenyang: ${Math.round(jar.hunger)}%`}
                >
                  <Utensils size={12} color={jar.hunger < 25 ? '#dc2626' : '#b45309'} />
                  <div className="meter-track">
                    <span
                      style={{
                        width: `${jar.hunger}%`,
                        background: jar.hunger < 25 ? '#dc2626' : '#d98218',
                      }}
                    />
                  </div>
                  <span>{Math.round(jar.hunger)}%</span>
                </div>
                {(jar.water < 35 || jar.hunger < 25) && (
                  <span
                    className="chip rose"
                    title="Air < 35% atau Kenyang < 25%: hasil koin sementara 0,4×"
                  >
                    0,4×
                  </span>
                )}
                {isKetapangActive && (
                  <span className="chip amber">Ketapang {fmtTime(jar.ketapangUntil - now)}</span>
                )}
                {isFlareActive && (
                  <span className="chip cyan">Flare {fmtTime(jar.flareUntil - now)}</span>
                )}
              </>
            )}
            {jar.hasFilter && (
              <button
                className="chip cyan equip-chip-btn"
                title="Klik untuk lepas Filter kembali ke Tas"
                onClick={() => removeJarEquip(jar.id, 'filter')}
              >
                <Wind size={11} /> Filter ×
              </button>
            )}
            {jar.hasLed && (
              <button
                className="chip amber equip-chip-btn"
                title="Klik untuk lepas Lampu LED kembali ke Tas"
                onClick={() => removeJarEquip(jar.id, 'ledLight')}
              >
                <Lightbulb size={11} /> LED ×
              </button>
            )}
            {jar.decor && jar.decor !== 'none' && (
              <button
                className="chip equip-chip-btn"
                style={{ background: '#dcfce7', color: '#14532d' }}
                title="Klik untuk lepas Dekorasi kembali ke Tas"
                onClick={() => removeJarDecor(jar.id)}
              >
                {DECOR_CATALOG[jar.decor].label.split(' ')[1] ?? DECOR_CATALOG[jar.decor].label} ×
              </button>
            )}
          </div>
        )}

        {/* Fish-only actions */}
        <div className="action-strip">
          {!fish ? (
            <button className="act-btn primary" title="Toko Telur & Ikan" onClick={onOpenFishShop}>
              <Egg size={15} />
            </button>
          ) : (
            <>
              {!isEgg && Math.floor(jar.bubbleBank) > 0 && (
                <button
                  className="act-btn amber"
                  title={`Panen +${Math.floor(jar.bubbleBank).toLocaleString('id-ID')} Koin`}
                  onClick={() => harvestJar(jar.id)}
                >
                  <Coins size={14} />
                  <span>+{formatCompactId(Math.floor(jar.bubbleBank))}</span>
                </button>
              )}
              <button
                className="act-btn emerald"
                title="Simpan ke Tas"
                aria-label="Simpan ke Tas"
                disabled={fish.isListed}
                onClick={() => storeFish(jar.id)}
              >
                <Archive size={15} />
              </button>
              {!isEgg && (
                <>
                  <button
                    className={`act-btn lock-btn ${fish.locked ? 'locked' : ''}`}
                    title={fish.locked ? 'Ikan terkunci — klik untuk buka kunci' : 'Kunci ikan favorit agar tidak sengaja terjual'}
                    aria-label={fish.locked ? 'Buka Kunci Ikan' : 'Kunci Ikan'}
                    onClick={() => {
                      setConfirmSell(false);
                      setShowMarketInput(false);
                      toggleFishLock({ jarId: jar.id });
                    }}
                  >
                    {fish.locked ? <Lock size={14} /> : <Unlock size={14} />}
                  </button>
                  {confirmSell ? (
                    <div className="sell-confirm-group">
                      <button
                        className="act-btn danger"
                        title="Konfirmasi jual ikan sekarang"
                        aria-label="Konfirmasi Jual"
                        disabled={fish.isListed || fish.locked}
                        onClick={() => {
                          setConfirmSell(false);
                          sellFish(jar.id);
                        }}
                      >
                        <Check size={13} />
                        <span>Yakin Jual</span>
                      </button>
                      <button
                        className="act-btn"
                        title="Batalkan penjualan"
                        aria-label="Batal Jual"
                        onClick={() => setConfirmSell(false)}
                      >
                        <X size={13} />
                        <span>Batal</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      className="act-btn danger"
                      title={
                        fish.locked
                          ? 'Ikan terkunci — buka kunci dulu untuk menjual'
                          : `Jual ikan (${sellVal?.coins.toLocaleString('id-ID')}${sellVal?.pearls ? ` + ${sellVal.pearls} Mutiara` : ''})`
                      }
                      aria-label="Jual"
                      disabled={fish.isListed || fish.locked}
                      onClick={() => setConfirmSell(true)}
                    >
                      <Coins size={13} />
                      <span>{formatCompactId(sellVal?.coins ?? 0)}</span>
                      {sellVal?.pearls ? (
                        <>
                          <Sparkles size={11} />
                          <span>{formatCompactId(sellVal.pearls)}</span>
                        </>
                      ) : null}
                    </button>
                  )}
                  {band && !fish.isListed && (
                    <button
                      className={`act-btn ${showMarketInput ? 'primary' : ''}`}
                      title={fish.locked ? 'Buka kunci dulu sebelum pasang ke Pasar' : 'Pasang ke Pasar Trade'}
                      aria-label="Pasang ke Pasar"
                      disabled={fish.locked}
                      onClick={() => setShowMarketInput((v) => !v)}
                    >
                      <Tag size={14} />
                    </button>
                  )}
                  <button
                    className="act-btn"
                    title="Kartu Pamer Cupang (Unduh / Bagikan)"
                    aria-label="Kartu Pamer"
                    onClick={() => setShowFishCard(true)}
                  >
                    <Share2 size={14} />
                  </button>
                </>
              )}
            </>
          )}
          <button className="btn-ico sm" title="Tutup" aria-label="Tutup" onClick={() => selectJar(null)}>
            <X size={14} />
          </button>
        </div>
      </div>

      {showFishCard && fish && !isEgg && (
        <FishCardModal
          fish={fish}
          incomePerSec={rate}
          onClose={() => setShowFishCard(false)}
        />
      )}

      {showMarketInput && fish && !isEgg && band && !fish.isListed && (
        <div className="status-market-bar">
          <Tag size={13} color="#235789" />
          <span className="mini-muted">
            {band.min}–{band.max} <Sparkles size={11} style={{ verticalAlign: 'middle' }} /> (10%)
          </span>
          <input
            className="number-input compact-input"
            type="number"
            min={band.min}
            max={band.max}
            placeholder={String(band.fair)}
            value={listPrice}
            onChange={(e) => setListPrice(e.target.value)}
          />
          <button
            className="btn-ico sm primary"
            title="Konfirmasi Listing"
            onClick={() => {
              const val = Number(listPrice || band.fair);
              if (listFishOnMarket(jar.id, val)) {
                setListPrice('');
                setShowMarketInput(false);
              }
            }}
          >
            <Check size={14} />
          </button>
          <button
            className="btn-ico sm"
            title="Batal pasang ke Pasar"
            aria-label="Batal Listing"
            onClick={() => {
              setListPrice('');
              setShowMarketInput(false);
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </section>
  );
};
