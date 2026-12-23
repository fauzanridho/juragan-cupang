import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Coins,
  Crown,
  Eye,
  Heart,
  Lock,
  Palette,
  RefreshCw,
  Trophy,
  X,
} from 'lucide-react';
import {
  getCurrentContestTheme,
  getCurrentWeekKey,
  MUTATION_LABELS,
  PATTERN_LABELS,
  RACK_THEMES,
  RARITY_BG,
  RARITY_BORDER,
  RARITY_LABELS,
  RARITY_ORDER,
  SHOP_LEVELS,
  TAIL_LABELS,
} from '../data/catalog';
import {
  fetchContestLeaderboard,
  fetchLeaderboard,
} from '../services/cloudService';
import { useGameStore } from '../store/useGameStore';
import { ContestEntryRow, LeaderboardEntry, PatternType, ShopLevel, TailType } from '../types/game';
import { formatCompactId } from '../utils/format';
import { FishThumb } from './FishThumb';
import { VisitModal } from './VisitModal';

interface ArenaModalProps {
  onClose: () => void;
}

const ALL_TAILS: TailType[] = ['plakat', 'halfmoon', 'crowntail', 'rosetail', 'dumbo'];
const ALL_PATTERNS: PatternType[] = ['solid', 'koi', 'marble', 'galaxy', 'avatar'];

export const ArenaModal: React.FC<ArenaModalProps> = ({ onClose }) => {
  const jars = useGameStore((s) => s.jars);
  const collectionLog = useGameStore((s) => s.collectionLog);
  const rackTheme = useGameStore((s) => s.rackTheme ?? 'teak');
  const trophies = useGameStore((s) => s.trophies ?? 0);
  const contestSubmission = useGameStore((s) => s.contestSubmission);
  const session = useGameStore((s) => s.session);
  const setRackTheme = useGameStore((s) => s.setRackTheme);
  const submitContestFish = useGameStore((s) => s.submitContestFish);

  const [tab, setTab] = useState<'contest' | 'leaderboard' | 'codex'>('contest');
  const [selectedJarId, setSelectedJarId] = useState<string>('');
  const [contestRows, setContestRows] = useState<ContestEntryRow[]>([]);
  const [lbSort, setLbSort] = useState<'coins' | 'collection_count' | 'trophies'>('coins');
  const [lbRows, setLbRows] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [visitTarget, setVisitTarget] = useState<{ id: string; username: string } | null>(null);

  const weekKey = getCurrentWeekKey();
  const theme = getCurrentContestTheme();
  const adultJars = jars.filter(
    (j) => j.fish && j.fish.stage === 'adult' && !j.fish.isEggPending && !j.fish.isListed
  );

  useEffect(() => {
    if (!selectedJarId && adultJars.length > 0) {
      setSelectedJarId(adultJars[0].id);
    }
  }, [adultJars, selectedJarId]);

  const loadContest = useCallback(async () => {
    setLoading(true);
    const rows = await fetchContestLeaderboard(weekKey);
    setContestRows(rows);
    setLoading(false);
  }, [weekKey]);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    const rows = await fetchLeaderboard(lbSort);
    setLbRows(rows);
    setLoading(false);
  }, [lbSort]);

  useEffect(() => {
    if (tab === 'contest') loadContest();
    if (tab === 'leaderboard') loadLeaderboard();
  }, [tab, loadContest, loadLeaderboard]);

  const handleSubmitContest = async () => {
    if (!selectedJarId) return;
    const res = submitContestFish(selectedJarId);
    if (res) {
      setTimeout(loadContest, 450);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Trophy size={19} color="#b45309" /> Arena & Ensiklopedia
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="chip amber">
              <Award size={11} /> {trophies} Piala
            </span>
            <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="tab-row">
          <button
            className={`tab-btn ${tab === 'contest' ? 'active' : ''}`}
            onClick={() => setTab('contest')}
          >
            <Trophy size={13} /> Kontes Mingguan
          </button>
          <button
            className={`tab-btn ${tab === 'leaderboard' ? 'active' : ''}`}
            onClick={() => setTab('leaderboard')}
          >
            <Crown size={13} /> Leaderboard
          </button>
          <button
            className={`tab-btn ${tab === 'codex' ? 'active' : ''}`}
            onClick={() => setTab('codex')}
          >
            <BookOpen size={13} /> Ensiklopedia & Tema ({collectionLog.length})
          </button>
        </div>

        {/* TAB 1: KONTES CUPANG MINGGUAN */}
        {tab === 'contest' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="contest-theme-banner">
              <div>
                <span className="chip purple">Minggu {weekKey}</span>
                <div style={{ fontWeight: 800, fontSize: '0.96rem', marginTop: 4 }}>
                  {theme.title}
                </div>
                <div className="mini-muted">{theme.desc}</div>
                <div className="mini-muted" style={{ marginTop: 3 }}>
                  Tips: Aktifkan <b>Cermin Flaring (+25)</b>, <b>Ketapang (+15)</b> & jaga air 100% sebelum mendaftar!
                </div>
              </div>
            </div>

            <div className="admin-card">
              <div className="section-label" style={{ marginTop: 0 }}>
                Daftarkan Cupang Dewasa Terbaikmu
              </div>
              {adultJars.length === 0 ? (
                <div className="mini-muted">
                  Belum ada ikan dewasa siap tampil di rak. Rawat ikan sampai dewasa dulu!
                </div>
              ) : (
                <div className="admin-row">
                  <select
                    className="select-input"
                    value={selectedJarId}
                    onChange={(e) => setSelectedJarId(e.target.value)}
                  >
                    {adultJars.map((j) => (
                      <option key={j.id} value={j.id}>
                        #{j.slotIndex + 1} {j.fish!.name} ({RARITY_LABELS[j.fish!.rarity]} •{' '}
                        {TAIL_LABELS[j.fish!.tail]} • {PATTERN_LABELS[j.fish!.pattern]})
                      </option>
                    ))}
                  </select>
                  <button className="btn compact emerald" onClick={handleSubmitContest}>
                    <Trophy size={13} /> Ikut Kontes
                  </button>
                </div>
              )}

              {contestSubmission && contestSubmission.weekKey === weekKey && (
                <div className="breed-preview" style={{ marginTop: 4 }}>
                  <span>
                    Entri Minggu Ini: <b>{contestSubmission.fishName}</b> (
                    {RARITY_LABELS[contestSubmission.rarity]})
                  </span>
                  <span className="chip amber">
                    Skor {contestSubmission.score} • {contestSubmission.tier}
                  </span>
                </div>
              )}
            </div>

            <div className="admin-card">
              <div className="admin-row" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 800, fontSize: '0.82rem' }}>
                  Klasemen Kontes Minggu Ini
                </span>
                <button className="btn compact" disabled={loading} onClick={loadContest}>
                  <RefreshCw size={12} /> Segarkan
                </button>
              </div>
              {contestRows.length === 0 ? (
                <div className="mini-muted">
                  Belum ada peserta minggu ini. Jadilah juragan pertama yang mendaftar!
                </div>
              ) : (
                <div className="admin-player-list">
                  {contestRows.map((row, idx) => (
                    <div className="admin-player-row" key={`${row.week_key}-${row.user_id}`}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`rank-badge ${idx < 3 ? `top-${idx + 1}` : ''}`}>
                          #{idx + 1}
                        </span>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: '0.8rem' }}>
                            {row.username}{' '}
                            {session?.id === row.user_id && <span className="chip">Kamu</span>}
                          </div>
                          <div className="mini-muted">
                            {row.fish_name} • {RARITY_LABELS[row.rarity]} • {TAIL_LABELS[row.tail]}
                            {row.mutation !== 'normal' ? ` • ${MUTATION_LABELS[row.mutation]}` : ''}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        <span className="chip amber">{row.score} pts</span>
                        {session?.id !== row.user_id && (
                          <button
                            className="btn compact"
                            title={`Kunjungi rak ${row.username}`}
                            onClick={() => setVisitTarget({ id: row.user_id, username: row.username })}
                          >
                            <Eye size={12} /> Kunjungi
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: LEADERBOARD GLOBAL */}
        {tab === 'leaderboard' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="admin-row" style={{ justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  className={`btn compact ${lbSort === 'coins' ? 'amber' : ''}`}
                  onClick={() => setLbSort('coins')}
                >
                  <Coins size={12} /> Terkaya
                </button>
                <button
                  className={`btn compact ${lbSort === 'collection_count' ? 'emerald' : ''}`}
                  onClick={() => setLbSort('collection_count')}
                >
                  <BookOpen size={12} /> Kolektor
                </button>
                <button
                  className={`btn compact ${lbSort === 'trophies' ? 'primary' : ''}`}
                  onClick={() => setLbSort('trophies')}
                >
                  <Trophy size={12} /> Piala
                </button>
              </div>
              <button className="btn compact" disabled={loading} onClick={loadLeaderboard}>
                <RefreshCw size={12} />
              </button>
            </div>

            {lbRows.length === 0 ? (
              <div className="mini-muted">
                Belum ada data leaderboard. Pastikan migrasi SQL Beta 1.1 & 1.2 sudah dijalankan.
              </div>
            ) : (
              <div className="admin-player-list">
                {lbRows.map((row, idx) => (
                  <div className="admin-player-row" key={row.id}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`rank-badge ${idx < 3 ? `top-${idx + 1}` : ''}`}>
                        #{idx + 1}
                      </span>
                      <div>
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: '0.82rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 5,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>{row.username}</span>
                          {row.title && <span className="title-badge">{row.title}</span>}
                          {session?.id === row.id && <span className="chip">Kamu</span>}
                        </div>
                        <div className="mini-muted">
                          {SHOP_LEVELS[(row.shop_level ?? 1) as ShopLevel]?.name ?? 'Lapak Teras'} •{' '}
                          {row.unlocked_slots} Toples • {row.collection_count} Koleksi • {row.trophies} Piala
                          {(row.likes_count ?? 0) > 0 && (
                            <span style={{ marginLeft: 5, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                              • <Heart size={10} fill="#e11d48" color="#e11d48" /> {row.likes_count}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <span className="chip amber">
                        {lbSort === 'coins' ? (
                          <span title={`${Number(row.coins).toLocaleString('id-ID')} Koin`} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Coins size={10} /> {formatCompactId(Number(row.coins))}
                          </span>
                        ) : lbSort === 'collection_count' ? (
                          `${row.collection_count} Varian`
                        ) : (
                          `${row.trophies} Piala`
                        )}
                      </span>
                      {session?.id !== row.id && (
                        <button
                          className="btn compact"
                          title={`Kunjungi rak ${row.username}`}
                          onClick={() => setVisitTarget({ id: row.id, username: row.username })}
                        >
                          <Eye size={12} /> Kunjungi
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ENSIKLOPEDIA VISUAL & TEMA RAK */}
        {tab === 'codex' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="section-label" style={{ marginTop: 0 }}>
              <Palette size={12} style={{ verticalAlign: 'middle' }} /> Tema Rak (Buka lewat Koleksi)
            </div>
            <div className="settings-layout-grid">
              {RACK_THEMES.map((t) => {
                const unlocked = collectionLog.length >= t.requiredCodex;
                const active = rackTheme === t.id;
                return (
                  <button
                    key={t.id}
                    className={`layout-option ${active ? 'active' : ''}`}
                    disabled={!unlocked}
                    onClick={() => setRackTheme(t.id)}
                  >
                    <span className="layout-option-title">
                      {!unlocked && <Lock size={12} style={{ marginRight: 4 }} />}
                      {t.label}
                    </span>
                    <span className="layout-option-desc">
                      {unlocked ? t.desc : `Buka di ${t.requiredCodex} koleksi unik`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="section-label">
              Album Varian Cupang ({collectionLog.length} ditemukan • Bonus +{collectionLog.length * 3}% Koin)
            </div>
            <div className="codex-album-grid">
              {RARITY_ORDER.map((r) =>
                ALL_TAILS.map((tail) => {
                  const foundPatterns = ALL_PATTERNS.filter((pat) =>
                    collectionLog.includes(`${r}:${tail}:${pat}`)
                  );
                  const discovered = foundPatterns.length > 0;
                  return (
                    <div
                      key={`${r}:${tail}`}
                      className={`codex-album-card ${discovered ? 'found' : 'locked'}`}
                      style={
                        discovered
                          ? { background: RARITY_BG[r], borderColor: RARITY_BORDER[r] }
                          : undefined
                      }
                    >
                      <div className={discovered ? '' : 'codex-silhouette'}>
                        <FishThumb
                          fish={{
                            tail,
                            pattern: foundPatterns[0] ?? 'solid',
                            mutation: 'normal',
                            primaryColor:
                              r === 'mythic'
                                ? '#ec4899'
                                : r === 'epic'
                                  ? '#8b5cf6'
                                  : r === 'rare'
                                    ? '#0ea5e9'
                                    : r === 'uncommon'
                                      ? '#16a34a'
                                      : '#d9381e',
                          }}
                          size={38}
                        />
                      </div>
                      <div className="slot-name" style={{ fontSize: '0.72rem' }}>
                        {discovered ? TAIL_LABELS[tail] : '???'}
                      </div>
                      <div className="slot-meta">
                        {RARITY_LABELS[r]} • {foundPatterns.length}/{ALL_PATTERNS.length} pola
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {visitTarget && (
        <VisitModal
          targetUserId={visitTarget.id}
          targetUsername={visitTarget.username}
          onClose={() => setVisitTarget(null)}
        />
      )}
    </div>
  );
};
