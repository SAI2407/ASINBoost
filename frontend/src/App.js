import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

function App() {
  const [asin, setAsin] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState(null);

  const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:4000';

  const submit = async () => {
    if (!asin) return;
    setError('');
    setLoading(true);
    try {
      const resp = await axios.post(`${API_BASE}/api/asin`, { asin });
      setResult(resp.data);
      // fetch history
      const h = await axios.get(`${API_BASE}/api/history/${asin}`);
      setHistory(h.data || []);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Unknown error';
      setError(msg);
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const openLightbox = (src) => {
    if (!src) return;
    setLightboxSrc(src);
    setLightboxOpen(true);
    // prevent background scroll
    document.body.style.overflow = 'hidden';
  };

  const closeLightbox = () => {
    setLightboxOpen(false);
    setLightboxSrc(null);
    document.body.style.overflow = '';
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && lightboxOpen) closeLightbox();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen]);

  return (
    <div className="app-container">
      <div className="header">
        <div style={{ flex: 1 }} />
        <div className="title">ASINBoost</div>
        <div style={{ flex: 1 }} />
      </div>

      <div className="controls">
        <input className="asin-input" placeholder="Enter ASIN (e.g. B0FHB4F4TN)" value={asin} onChange={e => setAsin(e.target.value)} />
        <button className="btn" onClick={submit} disabled={loading}>{loading ? (<><span className="spinner"/> Working...</>) : 'Optimize'}</button>
      </div>

      {error && <div className="error">{error}</div>}

      {result && (
        <div className="results">
          <div className="card">
            <h3>Original</h3>
            {result.original.image && <img src={result.original.image} alt={result.original.title} className="product-image" />}
            <div className="field-label">Title</div>
            <div>{result.original.title}</div>
            <div className="field-label">Bullets</div>
            <ul className="bullets">{(result.original.bullets || []).map((b, i) => <li key={i}>{b}</li>)}</ul>
            <div className="field-label">Description</div>
            <div>{result.original.description}</div>
          </div>

          <div className="card">
            <h3>Optimized</h3>
            {(result.optimized?.image || result.original.image) && (
              <div className="optimized-wrap" role="button" tabIndex={0} onClick={() => openLightbox(result.optimized?.image || result.original.image)} onKeyDown={(e)=>{ if(e.key==='Enter') openLightbox(result.optimized?.image || result.original.image)}}>
                <img src={result.optimized?.image || result.original.image} alt={result.optimized.title} className="product-image optimized-image" />
              </div>
            )}
            <div className="field-label">Title</div>
            <div>{result.optimized.title}</div>
            <div className="field-label">Bullets</div>
            <ul className="bullets">{(result.optimized.bullets || []).map((b, i) => <li key={i}>{b}</li>)}</ul>
            <div className="field-label">Description</div>
            <div>{result.optimized.description}</div>
            <div className="field-label">Keywords</div>
            <div className="keywords">{(result.optimized.keywords || []).map((k, i) => (
              <span key={i} className={`keyword-chip ${i % 3 === 0 ? '' : i % 3 === 1 ? 'alt' : 'success'}`}>{k}</span>
            ))}</div>
          </div>
        </div>
      )}

      <div className="history-list">
        <h3>History</h3>
        {history.length === 0 && <div className="small">No history for this ASIN yet.</div>}
        {history.map((h, idx) => (
          <div key={h.id} className={`history-item ${idx === 0 ? 'accent' : ''}`}>
            <div>
              <div><strong>{h.asin}</strong></div>
              <div className="small">{new Date(h.createdAt).toLocaleString()}</div>
            </div>
            <div className="small">{h.optimized?.title}</div>
          </div>
        ))}
      </div>
      {lightboxOpen && (
        <div className="lightbox-overlay" onClick={closeLightbox} role="dialog" aria-modal="true">
          <div className="lightbox-content" onClick={(e)=>e.stopPropagation()}>
            <img src={lightboxSrc} alt="Enlarged product" />
          </div>
          <div className="lightbox-close-hint">Press ESC or click outside to close</div>
        </div>
      )}
    </div>
  );
}

export default App;
