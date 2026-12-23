import React, { useState } from 'react';
import {
  Award,
  CalendarCheck,
  Check,
  Coins,
  Gift,
  ScrollText,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  getTodayDateKey,
  STREAK_REWARDS,
} from '../data/catalog';
import { countClaimableAchievements, getAchievementProgress } from '../engine/achievements';
import { useGameStore } from '../store/useGameStore';
import { formatCompactId } from '../utils/format';

interface MissionsModalProps {
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({ onClose }) => {
  const coins = useGameStore((s) => s.coins);
  const unlockedSlots = useGameStore((s) => s.unlockedSlots);
  const collectionLog = useGameStore((s) => s.collectionLog);
  const jars = useGameStore((s) => s.jars);
  const storedFish = useGameStore((s) => s.storedFish);
  const contestSubmission = useGameStore((s) => s.contestSubmission);
  const totalHarvestedCoins = useGameStore((s) => s.totalHarvestedCoins ?? 0);
  const totalBredCount = useGameStore((s) => s.totalBredCount ?? 0);
  const claimedAchievements = useGameStore((s) => s.claimedAchievements ?? []);
  const equippedTitle = useGameStore((s) => s.equippedTitle ?? null);

  const dailyOrders = useGameStore((s) => s.dailyOrders ?? []);
  const loginStreak = useGameStore((s) => s.loginStreak ?? 0);
  const lastCheckInDate = useGameStore((s) => s.lastCheckInDate ?? '');
  const claimDailyOrder = useGameStore((s) => s.claimDailyOrder);
  const claimDailyStreak = useGameStore((s) => s.claimDailyStreak);
  const claimAchievement = useGameStore((s) => s.claimAchievement);
  const equipTitle = useGameStore((s) => s.equipTitle);

  const today = getTodayDateKey();
  const checkedInToday = lastCheckInDate === today;

  const achSnapshot = {
    coins,
    unlockedSlots,
    collectionLog,
    jars,
    storedFish,
    contestSubmission,
    totalHarvestedCoins,
    totalBredCount,
    claimedAchievements,
  };
  const claimableAch = countClaimableAchievements(achSnapshot);
  const claimableOrders = dailyOrders.filter((o) => !o.claimed && o.progress >= o.target).length;
  const [tab, setTab] = useState<'orders' | 'streak' | 'achievements'>(
    !checkedInToday ? 'streak' : claimableAch > 0 && claimableOrders === 0 ? 'achievements' : 'orders'
  );

  const currentCycleDay = checkedInToday ? loginStreak : (loginStreak % 7) + 1;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 590 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <ScrollText size={19} color="#b45309" /> Misi, Daily Login & Achievement
          </h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="tab-row">
          <button
            className={`tab-btn ${tab === 'orders' ? 'active' : ''}`}
            onClick={() => setTab('orders')}
          >
            <ScrollText size={13} /> Daily Order {claimableOrders > 0 ? `(${claimableOrders})` : ''}
          </button>
          <button
            className={`tab-btn ${tab === 'streak' ? 'active' : ''}`}
            onClick={() => setTab('streak')}
          >
            <CalendarCheck size={13} /> Daily Login {!checkedInToday ? '• Baru' : ''}
          </button>
          <button
            className={`tab-btn ${tab === 'achievements' ? 'active' : ''}`}
            onClick={() => setTab('achievements')}
          >
            <Award size={13} /> Achievement & Title {claimableAch > 0 ? `(${claimableAch})` : ''}
          </button>
        </div>

        {tab === 'orders' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="mini-muted">
              Selesaikan pesanan pelanggan lokal hari ini untuk dapat Koin & Mutiara gratis. Diperbarui setiap hari.
            </div>
            {dailyOrders.map((ord) => {
              const pct = Math.min(100, Math.round((ord.progress / ord.target) * 100));
              const canClaim = !ord.claimed && ord.progress >= ord.target;
              return (
                <div className={`order-card ${ord.claimed ? 'done' : ''}`} key={ord.id}>
                  <div className="order-top">
                    <div>
                      <span className="chip amber">{ord.customerName}</span>
                      <div className="order-title">{ord.title}</div>
                    </div>
                    <div className="order-rewards">
                      <span className="chip">
                        <Coins size={10} /> {ord.rewardCoins}
                      </span>
                      <span className="chip cyan">
                        <Sparkles size={10} /> {ord.rewardPearls}
                      </span>
                    </div>
                  </div>
                  <div className="order-bottom">
                    <div className="order-bar-wrap">
                      <div className="mini-bar" style={{ height: 8 }}>
                        <span
                          style={{
                            width: `${pct}%`,
                            background: ord.claimed || canClaim ? '#1e6b52' : '#d98218',
                          }}
                        />
                      </div>
                      <span className="mini-muted">
                        {formatCompactId(ord.progress)} / {formatCompactId(ord.target)}
                      </span>
                    </div>
                    {ord.claimed ? (
                      <span className="chip" style={{ background: '#dcfce7', color: '#065f46' }}>
                        <Check size={11} /> Selesai
                      </span>
                    ) : (
                      <button
                        className={`btn compact ${canClaim ? 'emerald' : ''}`}
                        disabled={!canClaim}
                        onClick={() => claimDailyOrder(ord.id)}
                      >
                        {canClaim ? 'Klaim Hadiah' : 'Berjalan'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'streak' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="mini-muted">
              Login setiap hari untuk membuka hadiah bertahap hingga <b>Telur Epic + 8 Mutiara</b> di Hari ke-7!
            </div>

            <div className="streak-grid">
              {STREAK_REWARDS.map((r) => {
                const claimedDay = checkedInToday ? r.day <= loginStreak : r.day < currentCycleDay;
                const isTodaySlot = !checkedInToday && r.day === currentCycleDay;
                return (
                  <div
                    key={r.day}
                    className={`streak-day ${claimedDay ? 'claimed' : ''} ${
                      isTodaySlot ? 'today' : ''
                    } ${r.day === 7 ? 'grand' : ''}`}
                  >
                    <span className="streak-day-num">Hari {r.day}</span>
                    <Gift size={18} color={r.day === 7 ? '#b45309' : claimedDay ? '#1e6b52' : '#5c4332'} />
                    <span className="streak-day-label">{r.label}</span>
                    {claimedDay && (
                      <span className="streak-check">
                        <Check size={11} />
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              className={`btn full ${checkedInToday ? '' : 'emerald'}`}
              disabled={checkedInToday}
              onClick={claimDailyStreak}
            >
              {checkedInToday
                ? `Daily Login Hari ke-${loginStreak} Sudah Diklaim`
                : `Klaim Hadiah Hari ke-${currentCycleDay}`}
            </button>
          </div>
        )}

        {tab === 'achievements' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="admin-row" style={{ justifyContent: 'space-between' }}>
              <div className="mini-muted">
                Title aktif:{' '}
                {equippedTitle ? (
                  <span className="title-badge">{equippedTitle}</span>
                ) : (
                  <b>Belum dipasang</b>
                )}
              </div>
              {equippedTitle && (
                <button className="btn compact" onClick={() => equipTitle(null)}>
                  Lepas Title
                </button>
              )}
            </div>

            {ACHIEVEMENTS_CATALOG.map((ach) => {
              const prog = getAchievementProgress(achSnapshot, ach.id);
              const pct = Math.min(100, Math.round((prog.current / prog.target) * 100));
              const isEquipped = equippedTitle === ach.badgeTitle;
              return (
                <div className={`order-card ${prog.claimed ? 'done' : ''}`} key={ach.id}>
                  <div className="order-top">
                    <div>
                      <span className="title-badge">{ach.badgeTitle}</span>
                      <div className="order-title">{ach.title}</div>
                      <div className="mini-muted">{ach.desc}</div>
                    </div>
                    <div className="order-rewards">
                      <span className="chip">
                        <Coins size={10} /> {ach.rewardCoins}
                      </span>
                      <span className="chip cyan">
                        <Sparkles size={10} /> {ach.rewardPearls}
                      </span>
                    </div>
                  </div>
                  <div className="order-bottom">
                    <div className="order-bar-wrap">
                      <div className="mini-bar" style={{ height: 8 }}>
                        <span
                          style={{
                            width: `${pct}%`,
                            background: prog.unlocked ? '#1e6b52' : '#d98218',
                          }}
                        />
                      </div>
                      <span className="mini-muted">
                        {formatCompactId(prog.current)} / {formatCompactId(prog.target)}
                      </span>
                    </div>
                    {prog.claimed ? (
                      <button
                        className={`btn compact ${isEquipped ? 'amber' : ''}`}
                        disabled={isEquipped}
                        onClick={() => equipTitle(ach.badgeTitle)}
                      >
                        {isEquipped ? (
                          <>
                            <Check size={12} /> Terpasang
                          </>
                        ) : (
                          'Pasang Title'
                        )}
                      </button>
                    ) : (
                      <button
                        className={`btn compact ${prog.unlocked ? 'emerald' : ''}`}
                        disabled={!prog.unlocked}
                        onClick={() => claimAchievement(ach.id)}
                      >
                        {prog.unlocked ? 'Klaim & Buka Title' : 'Terkunci'}
                      </button>
                    )}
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
