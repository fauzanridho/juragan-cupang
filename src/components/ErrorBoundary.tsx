import React from 'react';
import { clearLocalSave } from '../services/storageAdapter';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tak terduga.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Juragan Cupang runtime error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <div className="modal" style={{ maxWidth: 420, textAlign: 'center' }}>
            <h2 style={{ fontFamily: 'Fredoka, sans-serif', margin: '0 0 8px' }}>
              Oops, Toplesnya Tumpah!
            </h2>
            <p className="mini-muted" style={{ marginBottom: 14 }}>
              {this.state.message}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                className="btn compact primary"
                onClick={() => window.location.reload()}
              >
                Muat Ulang
              </button>
              <button
                className="btn compact danger"
                onClick={() => {
                  clearLocalSave();
                  window.location.reload();
                }}
              >
                Reset Save Lokal
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
