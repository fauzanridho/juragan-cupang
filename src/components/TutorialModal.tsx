import React, { useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';

interface TutorialModalProps {
  username?: string;
  onFinish: () => void;
}

interface TutorialStep {
  badge: string;
  title: string;
  desc: string;
  tip: string;
  art: string;
  artAlt: string;
}

const STEPS: TutorialStep[] = [
  {
    badge: 'Langkah 1 dari 4',
    title: 'Klik Toples untuk Panen Koin',
    desc: 'Cupangmu menghasilkan koin otomatis di sarang busa, bahkan saat kamu offline. Klik toples kapan saja untuk memanen koin dan melihat status ikan di bilah atas.',
    tip: 'Kamu mulai dengan cupang pertamamu "Bintang" dan 1 toples kosong siap pakai.',
    art: '/assets/mascot_betta.png',
    artAlt: 'Panen Koin Cupang',
  },
  {
    badge: 'Langkah 2 dari 4',
    title: 'Rawat lewat Tas di Bawah Layar',
    desc: 'Buka Tas di bagian bawah untuk memilih atau menggeser Pelet, Jentik, Daun Ketapang, Ganti Air, hingga Filter & LED langsung ke toples.',
    tip: 'Ikan tidak akan mati, tapi jika Air < 35% atau Kenyang < 25%, hasil koin turun jadi 0,4× sampai dirawat lagi.',
    art: '/assets/icon_ketapang.png',
    artAlt: 'Perawatan dari Tas',
  },
  {
    badge: 'Langkah 3 dari 4',
    title: 'Beli Telur, Kawinkan & Jual di Pasar',
    desc: 'Kunjungi Toko Ikan untuk beli telur atau ikan baru, lalu silangkan 2 indukan dewasa di menu Kawin untuk mengejar rarity Epic, Mythic, dan mutasi langka.',
    tip: 'Gunakan Pasar Mutiara untuk menjual cupang terbaikmu dan membeli ikan langka dari juragan lain.',
    art: '/assets/icon_egg.png',
    artAlt: 'Telur dan Kawin Cupang',
  },
  {
    badge: 'Langkah 4 dari 4',
    title: 'Manfaatkan Cuaca & Event Global',
    desc: 'Perhatikan ikon cuaca di bilah atas: Hujan menaikkan peluang mutasi, Bulan Purnama memberi bonus koin, dan Golden Hour mempercepat panen.',
    tip: 'Kamu bisa mengganti tampilan rak (Rak Kayu, Geser, Grid Padat, Dropdown) kapan saja di Pengaturan.',
    art: '/assets/betta_halfmoon.png',
    artAlt: 'Cuaca dan Pengaturan Rak',
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ username, onFinish }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const step = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div className="overlay">
      <div className="modal tutorial-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <BookOpen size={18} color="#1e6b52" /> Panduan Juragan Baru
          </h2>
          <button
            className="btn compact"
            type="button"
            onClick={onFinish}
            title="Lewati panduan"
          >
            Lewati <X size={13} />
          </button>
        </div>

        {stepIdx === 0 && username && (
          <div className="tutorial-greeting">
            Halo <b>{username}</b>! Ini 4 langkah singkat untuk memulai toko cupangmu.
          </div>
        )}

        <div className="tutorial-stage">
          <div className="tutorial-art-frame">
            <img src={step.art} alt={step.artAlt} className="tutorial-art" />
          </div>
          <div className="tutorial-copy">
            <span className="chip amber">{step.badge}</span>
            <h3 className="tutorial-step-title">{step.title}</h3>
            <p className="tutorial-step-desc">{step.desc}</p>
            <div className="tutorial-tip">
              <Sparkles size={14} color="#b45309" style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{step.tip}</span>
            </div>
          </div>
        </div>

        <div className="tutorial-footer">
          <div className="tutorial-dots" aria-label="Progres panduan">
            {STEPS.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Langkah ${idx + 1}`}
                className={`tutorial-dot ${idx === stepIdx ? 'active' : ''}`}
                onClick={() => setStepIdx(idx)}
              />
            ))}
          </div>

          <div className="tutorial-nav-btns">
            {stepIdx > 0 && (
              <button
                type="button"
                className="btn compact"
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={14} /> Sebelumnya
              </button>
            )}
            {!isLast ? (
              <button
                type="button"
                className="btn compact primary"
                onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
              >
                Lanjut <ChevronRight size={14} />
              </button>
            ) : (
              <button type="button" className="btn compact emerald" onClick={onFinish}>
                Mulai Bermain
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
