import React, { useState } from 'react';
import {
  CalendarCheck,
  Check,
  Coins,
  Gift,
  ScrollText,
  Sparkles,
  X,
} from 'lucide-react';
import { getTodayDateKey, STREAK_REWARDS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';

interface MissionsModalProps {
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({ onClose }) => {
  const dailyOrders = useGameStore((s) => s.dailyOrders ?? []);
  const loginStreak = useGameStore((s) => s.loginStreak ?? 0);
  const lastCheckInDate = useGameStore((s) => s.lastCheckInDate ?? '');
  const claimDailyOrder = useGameStore((s) => s.claimDailyOrder);
  const claimDailyStreak = useGameStore((s) => s.claimDailyStreak);

  const today = getTodayDateKey();
  const checkedInToday = lastCheckInDate === today;
  const [tab, setTab] = useState<'orders' | 'streak'>(!checkedInToday ? 'streak' : 'orders');

  const claimableOrders = dailyOrders.filter((o) => !o.claimed && o.progress >= o.target).length;
  const currentCycleDay = checkedInToday ? loginStreak : ((loginStreak % 7) + 1);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <ScrollText size={19} color="#b45309" /> Misi & Absen Harian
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
            <ScrollText size={13} /> Pesanan Pelanggan {claimableOrders > 0 ? `(${claimableOrders})` : ''}
          </button>
          <button
            className={`tab-btn ${tab === 'streak' ? 'active' : ''}`}
            onClick={() => setTab('streak')}
          >
            <CalendarCheck size={13} /> Absen 7 Hari {!checkedInToday ? '• Baru' : ''}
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
                        {ord.progress.toLocaleString('id-ID')} / {ord.target.toLocaleString('id-ID')}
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
              Absen setiap hari untuk membuka hadiah bertahap hingga <b>Telur Epik + 8 Mutiara</b> di Hari ke-7!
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
                ? `Absen Hari ke-${loginStreak} Sudah Diklaim`
                : `Klaim Hadiah Hari ke-${currentCycleDay}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
