import React, { useState } from 'react';
import {
  Cloud,
  LogIn,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  loadCloudSave,
  saveCloudSave,
  signInWithEmail,
  signUpWithEmail,
} from '../services/cloudService';
import { useGameStore } from '../store/useGameStore';

export const WelcomeScreen: React.FC = () => {
  const setSession = useGameStore((s) => s.setSession);
  const hydrateFromCloud = useGameStore((s) => s.hydrateFromCloud);
  const initNewPlayerState = useGameStore((s) => s.initNewPlayerState);
  const getSerializableState = useGameStore((s) => s.getSerializableState);
  const showToast = useGameStore((s) => s.showToast);

  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; kind: 'info' | 'error' } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    if (mode === 'login') {
      const res = await signInWithEmail(email, password);
      if (res.error) {
        setFeedback({ text: res.error, kind: 'error' });
      } else if (res.session) {
        const cloud = await loadCloudSave(res.session.id);
        if (cloud) {
          hydrateFromCloud(cloud);
        } else {
          initNewPlayerState();
          await saveCloudSave(res.session.id, getSerializableState());
        }
        setSession(res.session);
        showToast(`Selamat datang kembali, ${res.session.username}!`, 'success');
      }
    } else {
      const res = await signUpWithEmail(email, password, username);
      if (res.error) {
        setFeedback({ text: res.error, kind: 'error' });
      } else if (res.session) {
        initNewPlayerState();
        await saveCloudSave(res.session.id, getSerializableState());
        setSession(res.session);
        showToast(`Selamat datang di Juragan Cupang, ${res.session.username}!`, 'success');
      } else if (res.message) {
        setFeedback({ text: res.message, kind: 'info' });
        setMode('login');
      }
    }

    setBusy(false);
  };

  return (
    <div className="welcome-shell">
      <div className="welcome-card">
        <div className="welcome-hero">
          <div className="welcome-badge-row">
            <span className="beta-stamp">BETA 1.0</span>
            <span className="welcome-cloud-pill">
              <Cloud size={12} /> Cloud Save Otomatis
            </span>
          </div>

          <div className="welcome-brand-block">
            <img
              src="/assets/mascot_betta.png"
              alt="Juragan Cupang"
              className="welcome-mascot"
            />
            <div>
              <h1 className="welcome-title">Juragan Cupang</h1>
              <p className="welcome-tagline">
                Kelola rak toko ikan hiasmu sendiri. Tetaskan telur langka, rawat cupang, dan
                kawinkan genetik terbaik.
              </p>
            </div>
          </div>

          <div className="welcome-highlights">
            <div className="welcome-feat">
              <img src="/assets/icon_egg.png" alt="Tetaskan" className="welcome-feat-img" />
              <div>
                <div className="welcome-feat-title">Koleksi & Mutasi</div>
                <div className="welcome-feat-desc">
                  Dari Common sampai Mythic dengan mutasi langka saat hujan & bulan purnama.
                </div>
              </div>
            </div>
            <div className="welcome-feat">
              <img src="/assets/icon_ketapang.png" alt="Rawat" className="welcome-feat-img" />
              <div>
                <div className="welcome-feat-title">Rawat & Panen Busa</div>
                <div className="welcome-feat-desc">
                  Gunakan pelet, jentik, daun ketapang, filter, hingga LED untuk lipatkan koin.
                </div>
              </div>
            </div>
            <div className="welcome-feat">
              <img src="/assets/betta_halfmoon.png" alt="Kawin" className="welcome-feat-img" />
              <div>
                <div className="welcome-feat-title">Kawin & Pasar Mutiara</div>
                <div className="welcome-feat-desc">
                  Silangkan indukan dewasa dari Rak atau Tas dan jual di Pasar Mutiara.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="welcome-auth">
          <div className="welcome-auth-head">
            <h2>
              <Sparkles size={17} color="#b45309" />{' '}
              {mode === 'register' ? 'Mulai Jadi Juragan' : 'Masuk ke Rakmu'}
            </h2>
            <p className="mini-muted" style={{ margin: '3px 0 0' }}>
              Daftar atau masuk terlebih dahulu agar progres rakmu tersimpan aman.
            </p>
          </div>

          <div className="tab-row" style={{ marginBottom: 10 }}>
            <button
              type="button"
              className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                setMode('register');
                setFeedback(null);
              }}
            >
              <UserPlus size={14} /> Daftar Baru
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                setMode('login');
                setFeedback(null);
              }}
            >
              <LogIn size={14} /> Masuk
            </button>
          </div>

          <form onSubmit={handleSubmit} className="welcome-form">
            {mode === 'register' && (
              <label className="welcome-field">
                <span>Nama Juragan</span>
                <input
                  className="select-input"
                  type="text"
                  placeholder="Contoh: RakaBetta"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={24}
                  required
                />
              </label>
            )}

            <label className="welcome-field">
              <span>Email</span>
              <input
                className="select-input"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>

            <label className="welcome-field">
              <span>Kata Sandi</span>
              <input
                className="select-input"
                type="password"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </label>

            {feedback && (
              <div
                className={`welcome-feedback ${feedback.kind === 'error' ? 'error' : 'info'}`}
              >
                {feedback.text}
              </div>
            )}

            <button
              type="submit"
              className={`btn full ${mode === 'register' ? 'emerald' : 'primary'}`}
              disabled={busy}
            >
              {busy
                ? 'Memproses...'
                : mode === 'register'
                ? 'Daftar & Mulai Main'
                : 'Masuk ke Toko'}
            </button>
          </form>

          <div className="welcome-auth-note">
            Pemain baru akan mendapat panduan singkat di awal. Pemain lama langsung melanjutkan
            raknya.
          </div>
        </div>
      </div>
    </div>
  );
};
