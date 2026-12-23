import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Coins,
  Heart,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import {
  getTodayDateKey,
  MUTATION_LABELS,
  PATTERN_LABELS,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_LABELS,
  SHOP_LEVELS,
  TAIL_LABELS,
} from '../data/catalog';
import { fetchPlayerShowcase, likePlayerShop } from '../services/cloudService';
import { useGameStore } from '../store/useGameStore';
import { PlayerShowcase, ShopLevel } from '../types/game';
import { FishThumb } from './FishThumb';

interface VisitModalProps {
  targetUserId: string;
  targetUsername: string;
  onClose: () => void;
}

export const VisitModal: React.FC<VisitModalProps> = ({
  targetUserId,
  targetUsername,
  onClose,
}) => {
  const session = useGameStore((s) => s.session);
  const visitedTodayDate = useGameStore((s) => s.visitedTodayDate);
  const visitedTodayIds = useGameStore((s) => s.visitedTodayIds ?? []);
  const recordSocialVisit = useGameStore((s) => s.recordSocialVisit);

  const [showcase, setShowcase] = useState<PlayerShowcase | null>(null);
  const [loading, setLoading] = useState(true);
  const [liking, setLiking] = useState(false);

  const isSelf = session?.id === targetUserId;
  const alreadyVisited =
    visitedTodayDate === getTodayDateKey() && visitedTodayIds.includes(targetUserId);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    fetchPlayerShowcase(targetUserId).then((res) => {
      if (mounted) {
        setShowcase(res);
        setLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [targetUserId]);

  const handleLikeAndFeed = async () => {
    if (isSelf || alreadyVisited || liking) return;
    setLiking(true);
    const res = await likePlayerShop(targetUserId);
    if (res.ok && showcase) {
      setShowcase({
        ...showcase,
        likes_count: res.likesCount ?? showcase.likes_count + 1,
      });
    }
    recordSocialVisit(targetUserId, showcase?.username || targetUsername);
    setLiking(false);
  };

  const shopLvlKey = (
    showcase?.shop_level === 2 || showcase?.shop_level === 3 ? showcase.shop_level : 1
  ) as ShopLevel;
  const shopLevelMeta = SHOP_LEVELS[shopLvlKey];
  const occupiedJars = (showcase?.jars ?? []).filter((j) => j.fish && !j.fish.isEggPending);

  return (
    <div className="overlay" style={{ zIndex: 110 }} onClick={onClose}>
      <div className="modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>
              <Store size={18} color="#9c590c" /> Toko {showcase?.username || targetUsername}
            </h2>
            {showcase?.title && (
              <span className="title-badge" style={{ marginTop: 3 }}>
                {showcase.title}
              </span>
            )}
          </div>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {loading ? (
          <div className="mini-muted" style={{ padding: '24px 8px', textAlign: 'center' }}>
            Membuka etalase toko {targetUsername}...
          </div>
        ) : !showcase ? (
          <div className="mini-muted" style={{ padding: '20px 8px', textAlign: 'center' }}>
            Etalase toko belum tersedia atau migrasi SQL Beta 1.2 belum dijalankan.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="visit-header-bar">
              <div className="visit-meta-chips">
                <span className="chip amber">
                  <Store size={11} /> {shopLevelMeta.name}
                </span>
                <span className="chip rose">
                  <Heart size={11} /> {showcase.likes_count} Like
                </span>
                <span className="chip">
                  <BookOpen size={11} /> {showcase.collection_count} Koleksi
                </span>
                <span className="chip purple">
                  <Award size={11} /> {showcase.trophies} Piala
                </span>
              </div>

              {!isSelf && (
                <button
                  className={`btn compact ${alreadyVisited ? '' : 'emerald'}`}
                  disabled={alreadyVisited || liking}
                  onClick={handleLikeAndFeed}
                >
                  <Heart size={13} />
                  {alreadyVisited ? (
                    'Sudah Dikunjungi Hari Ini'
                  ) : (
                    <>
                      Like & Tabur Pakan (+75 <Coins size={11} /> +1 <Sparkles size={11} />)
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="section-label" style={{ marginTop: 0 }}>
              Etalase Cupang ({occupiedJars.length}/{showcase.unlocked_slots} Toples Terisi)
            </div>

            {occupiedJars.length === 0 ? (
              <div className="mini-muted" style={{ padding: '16px 6px', textAlign: 'center' }}>
                Rak toko ini sedang kosong atau belum tersinkron ke Cloud.
              </div>
            ) : (
              <div className="slot-grid">
                {occupiedJars.map((jar) => {
                  const f = jar.fish!;
                  return (
                    <div
                      key={jar.id}
                      className="slot-card"
                      style={{
                        background: RARITY_BG[f.rarity],
                        borderColor: RARITY_BORDER[f.rarity],
                      }}
                    >
                      <div className="slot-visual">
                        <FishThumb fish={f} size={48} />
                      </div>
                      <div className="slot-info">
                        <div className="slot-name">{f.name}</div>
                        <div className="slot-meta">
                          {RARITY_LABELS[f.rarity]} • {TAIL_LABELS[f.tail]}
                        </div>
                        <div className="slot-meta">
                          {PATTERN_LABELS[f.pattern]}
                          {f.mutation !== 'normal' ? ` • ${MUTATION_LABELS[f.mutation]}` : ''} • G
                          {f.generation}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
