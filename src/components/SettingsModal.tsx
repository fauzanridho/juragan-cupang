import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDownSquare,
  Columns,
  GalleryHorizontal,
  Grid,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  getSoundVolume,
  isSoundMuted,
  playBubblePop,
  setSoundMuted,
  setSoundVolume,
} from '../engine/audio';
import { useGameStore } from '../store/useGameStore';

export type RackLayoutMode = 'shelf' | 'carousel' | 'compact' | 'dropdown';

interface SettingsModalProps {
  layout: RackLayoutMode;
  onChangeLayout: (mode: RackLayoutMode) => void;
  onOpenTutorial?: () => void;
  onClose: () => void;
}

const LAYOUT_OPTIONS: {
  id: RackLayoutMode;
  label: string;
  desc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'shelf',
    label: 'Rak Kayu',
    desc: 'Etalase papan kayu bertingkat',
    icon: <Columns size={18} />,
  },
  {
    id: 'carousel',
    label: 'Geser',
    desc: '1 baris geser kanan-kiri',
    icon: <GalleryHorizontal size={18} />,
  },
  {
    id: 'compact',
    label: 'Grid Padat',
    desc: 'Ukuran mini muat banyak',
    icon: <Grid size={18} />,
  },
  {
    id: 'dropdown',
    label: 'Dropdown',
    desc: 'Fokus 1 toples + pemilih',
    icon: <ChevronDownSquare size={18} />,
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  layout,
  onChangeLayout,
  onOpenTutorial,
  onClose,
}) => {
  const resetGame = useGameStore((s) => s.resetGame);
  const [muted, setMuted] = useState(isSoundMuted());
  const [volume, setVolume] = useState(Math.round(getSoundVolume() * 100));
  const [confirmReset, setConfirmReset] = useState(false);

  const handleToggleMute = () => {
    const next = setSoundMuted(!muted);
    setMuted(next);
    if (!next) playBubblePop();
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    setSoundVolume(val / 100);
    if (val > 0 && muted) {
      setSoundMuted(false);
      setMuted(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <Settings size={19} color="#5c4332" /> Pengaturan
          </h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="section-label">Tampilan Rak Toples</div>
        <div className="settings-layout-grid">
          {LAYOUT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              className={`layout-option ${layout === opt.id ? 'active' : ''}`}
              onClick={() => onChangeLayout(opt.id)}
            >
              <span className="layout-option-ico">{opt.icon}</span>
              <span className="layout-option-title">{opt.label}</span>
              <span className="layout-option-desc">{opt.desc}</span>
            </button>
          ))}
        </div>

        <div className="section-label">Suara & Efek</div>
        <div className="audio-control-box">
          <button
            className={`btn-ico ${muted ? 'danger' : 'emerald'}`}
            title={muted ? 'Aktifkan Suara' : 'Matikan Suara'}
            onClick={handleToggleMute}
          >
            {muted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            type="range"
            className="volume-slider"
            min={0}
            max={100}
            value={muted ? 0 : volume}
            onChange={(e) => handleVolumeChange(Number(e.target.value))}
            onMouseUp={() => {
              if (!muted && volume > 0) playBubblePop();
            }}
            onTouchEnd={() => {
              if (!muted && volume > 0) playBubblePop();
            }}
          />
          <span className="volume-val">{muted ? '0%' : `${volume}%`}</span>
        </div>

        {onOpenTutorial && (
          <>
            <div className="section-label">Panduan Bermain</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span className="mini-muted">Ingin membaca ulang cara main Juragan Cupang?</span>
              <button
                className="btn compact emerald"
                onClick={() => {
                  onClose();
                  onOpenTutorial();
                }}
              >
                <BookOpen size={13} /> Lihat Panduan
              </button>
            </div>
          </>
        )}

        <div className="section-label">Data Permainan</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <span className="mini-muted">Hapus progres lokal dan mulai rak baru dari awal.</span>
          {!confirmReset ? (
            <button className="btn compact danger" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={13} /> Reset
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn compact" onClick={() => setConfirmReset(false)}>
                Batal
              </button>
              <button
                className="btn compact danger"
                onClick={() => {
                  resetGame();
                  setConfirmReset(false);
                  onClose();
                }}
              >
                Yakin Reset
              </button>
            </div>
          )}
        </div>

        <div className="settings-footer">
          <span>Juragan Cupang</span>
          <span className="beta-stamp">BETA 1.0</span>
        </div>
      </div>
    </div>
  );
};
