import React, { useState } from 'react';
import { Cloud, CloudOff, LogIn, LogOut, Shield, User, UserPlus, X } from 'lucide-react';
import {
  loadCloudSave,
  saveCloudSave,
  signInWithEmail,
  signOutSession,
  signUpWithEmail,
} from '../services/cloudService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { useGameStore } from '../store/useGameStore';

interface AuthModalProps {
  onClose: () => void;
  onOpenAdmin: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ onClose, onOpenAdmin }) => {
  const session = useGameStore((s) => s.session);
  const setSession = useGameStore((s) => s.setSession);
  const showToast = useGameStore((s) => s.showToast);
  const getSerializableState = useGameStore((s) => s.getSerializableState);
  const hydrateFromCloud = useGameStore((s) => s.hydrateFromCloud);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [demoAsAdmin, setDemoAsAdmin] = useState(true);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);

    if (mode === 'login') {
      const res = await signInWithEmail(email, password, demoAsAdmin);
      if (res.error) {
        setFeedback(res.error);
      } else if (res.session) {
        setSession(res.session);
        if (res.session.mode === 'supabase') {
          const cloud = await loadCloudSave(res.session.id);
          if (cloud && cloud.lastSavedAt > useGameStore.getState().lastSavedAt) {
            hydrateFromCloud(cloud);
            showToast('Login berhasil! Save terbaru dari Cloud dimuat.', 'success');
          } else {
            await saveCloudSave(res.session.id, getSerializableState());
            showToast(`Selamat datang, ${res.session.username}!`, 'success');
          }
        } else {
          showToast(
            `Login lokal aktif sebagai ${res.session.username}${res.session.role === 'admin' ? ' (Admin)' : ''}.`,
            'success'
          );
        }
        onClose();
      }
    } else {
      const res = await signUpWithEmail(email, password, username, demoAsAdmin);
      if (res.error) {
        setFeedback(res.error);
      } else {
        if (res.session) {
          setSession(res.session);
          if (res.session.mode === 'supabase') {
            await saveCloudSave(res.session.id, getSerializableState());
          }
          showToast(res.message || 'Akun aktif!', 'success');
          onClose();
        } else if (res.message) {
          setFeedback(res.message);
        }
      }
    }
    setBusy(false);
  };

  const handleManualSync = async () => {
    if (!session) return;
    setBusy(true);
    const res = await saveCloudSave(session.id, getSerializableState());
    if (res.ok) {
      showToast('Progress berhasil disimpan ke Supabase Cloud!', 'success');
    } else {
      showToast(`Gagal sync: ${res.error}`, 'warn');
    }
    setBusy(false);
  };

  const handleLogout = async () => {
    setBusy(true);
    await signOutSession();
    setSession(null);
    showToast('Kamu telah logout.', 'info');
    setBusy(false);
    onClose();
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <User size={19} color="#235789" /> Akun & Cloud Save
          </h2>
          <button className="btn-ico" aria-label="Tutup" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="cloud-status-bar">
          {isSupabaseConfigured ? (
            <span className="chip cyan">
              <Cloud size={12} /> Supabase Terhubung
            </span>
          ) : (
            <span className="chip amber">
              <CloudOff size={12} /> Mode Lokal (isi .env untuk Supabase Live)
            </span>
          )}
        </div>

        {session ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            <div className="item-card">
              <div className="item-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{session.username}</span>
                {session.role === 'admin' && (
                  <span className="chip purple">
                    <Shield size={10} /> Admin
                  </span>
                )}
              </div>
              <div className="item-desc">{session.email}</div>
            </div>

            {session.role === 'admin' && (
              <button
                className="btn compact amber full"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
              >
                <Shield size={14} /> Buka Admin Panel (Event & Cuaca)
              </button>
            )}

            {session.mode === 'supabase' && (
              <button className="btn compact primary full" disabled={busy} onClick={handleManualSync}>
                <Cloud size={14} /> Simpan Progress ke Cloud Sekarang
              </button>
            )}

            <button className="btn compact danger full" disabled={busy} onClick={handleLogout}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 10 }}>
            <div className="tab-row" style={{ marginBottom: 2 }}>
              <button
                type="button"
                className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => setMode('login')}
              >
                <LogIn size={13} /> Masuk
              </button>
              <button
                type="button"
                className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => setMode('register')}
              >
                <UserPlus size={13} /> Daftar
              </button>
            </div>

            {mode === 'register' && (
              <input
                className="select-input"
                type="text"
                placeholder="Username juragan"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            )}

            <input
              className="select-input"
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <input
              className="select-input"
              type="password"
              placeholder="Kata sandi (min 6 karakter)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />

            {!isSupabaseConfigured && (
              <label className="demo-admin-check">
                <input
                  type="checkbox"
                  checked={demoAsAdmin}
                  onChange={(e) => setDemoAsAdmin(e.target.checked)}
                />
                <span>Masuk sebagai Admin Demo (untuk uji Admin Panel lokal)</span>
              </label>
            )}

            {feedback && <div className="notice-box" style={{ marginBottom: 0 }}>{feedback}</div>}

            <button type="submit" className="btn compact primary full" disabled={busy}>
              {busy ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Daftar Akun'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
