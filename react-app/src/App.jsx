import React, { useState, useEffect } from 'react';
import { BOOKS } from './data/books.js';

const API_BASE = 'http://localhost:3000';
const TOKEN_KEY = 'bb_jwt';

export default function App() {
  const [books] = useState(BOOKS);
  const [selected, setSelected] = useState(BOOKS[0]);
  const [pageIdx, setPageIdx] = useState(0);
  const [serverOk, setServerOk] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authErr, setAuthErr] = useState('');
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => {
        if (!r.ok) return;
        setServerOk(true);
        const saved = localStorage.getItem(TOKEN_KEY);
        if (!saved) return;
        return fetch(`${API_BASE}/api/me`, {
          headers: { Authorization: `Bearer ${saved}` },
          credentials: 'include'
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.user) setUser(data.user);
            else {
              localStorage.removeItem(TOKEN_KEY);
              setToken('');
            }
          });
      })
      .catch(() => setServerOk(false));
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthErr('');
    try {
      const res = await fetch(`${API_BASE}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthErr(data.error || 'Sign in failed.');
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setUser(data.user);
      setUsername('');
      setPassword('');
    } catch {
      setAuthErr('Cannot reach Node.js backend at http://localhost:3000');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE}/api/logout`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include'
      });
    } catch {}
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    setUser(null);
  };

  const page = selected.pages[pageIdx];

  const askAI = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    if (serverOk) {
      const res = await fetch(`${API_BASE}/api/ai/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        credentials: 'include',
        body: JSON.stringify({
          book: { ...selected, pages: selected.pages.map((p) => [p.title, p.text, '', p.summary]) },
          pageIndex: pageIdx,
          query
        })
      });
      const data = await res.json();
      setAnswer(data.answer || 'No matching passage found.');
    } else {
      setAnswer(page.summary);
    }
  };

  if (!user) {
    return (
      <div style={{ fontFamily: 'Inter, Arial, sans-serif', minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f6f8f9', padding: 24 }}>
        <form onSubmit={handleLogin} style={{ background: '#fff', border: '1px solid #e2e7e8', borderRadius: 14, padding: 28, width: '100%', maxWidth: 380, display: 'grid', gap: 12 }}>
          <h2 style={{ margin: 0 }}>Sign in to BookBridge AI</h2>
          <small style={{ color: '#617076' }}>JWT Authentication · {serverOk ? 'Server connected' : 'Start Node.js backend (npm start)'}</small>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => { setUsername('janani'); setPassword('reader123'); }} style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e7e8', background: '#f6f8f9', cursor: 'pointer' }}>
              Janani P. (Reader)
            </button>
            <button type="button" onClick={() => { setUsername('nivetha'); setPassword('admin123'); }} style={{ flex: 1, padding: '8px 10px', borderRadius: 8, border: '1px solid #e2e7e8', background: '#f6f8f9', cursor: 'pointer' }}>
              Nivetha E. (Admin)
            </button>
          </div>
          <label style={{ display: 'grid', gap: 4, fontSize: 13 }}>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="janani or nivetha" style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e7e8' }} />
          </label>
          <label style={{ display: 'grid', gap: 4, fontSize: 13 }}>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="Enter password" style={{ padding: 10, borderRadius: 8, border: '1px solid #e2e7e8' }} />
          </label>
          {authErr && <p style={{ color: '#c0392b', margin: 0, fontSize: 13 }}>{authErr}</p>}
          <button type="submit" style={{ padding: '11px 16px', borderRadius: 8, border: 0, background: '#09684e', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
            Sign in
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: 'Inter, Arial, sans-serif', maxWidth: 1100, margin: '0 auto', padding: 24 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, gap: 12 }}>
        <h1 style={{ margin: 0 }}>BookBridge AI (React + Node.js)</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ color: serverOk ? '#09684e' : '#617076', fontWeight: 600, fontSize: 13 }}>
            {serverOk ? '● Server connected' : '● Offline mode'}
          </span>
          <span style={{ background: '#e5f4ed', color: '#09684e', padding: '6px 10px', borderRadius: 20, fontSize: 13, fontWeight: 600 }}>
            {user.initials} · {user.name} ({user.role})
          </span>
          <button onClick={handleLogout} style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e7e8', background: '#fff', cursor: 'pointer', fontWeight: 600 }}>
            Sign out
          </button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20 }}>
        <aside style={{ border: '1px solid #e2e7e8', borderRadius: 12, padding: 16 }}>
          <h3>Library ({books.length})</h3>
          {books.map((b) => (
            <button
              key={b.id}
              onClick={() => { setSelected(b); setPageIdx(0); setAnswer(''); }}
              style={{
                display: 'block', width: '100%', textAlign: 'left', padding: '10px 12px',
                marginTop: 8, borderRadius: 8, border: '1px solid #e2e7e8',
                background: selected.id === b.id ? '#e5f4ed' : '#fff', cursor: 'pointer'
              }}
            >
              <strong>{b.title}</strong>
              <div style={{ fontSize: 12, color: '#617076' }}>{b.author} · {b.topic}</div>
            </button>
          ))}
        </aside>

        <main style={{ border: '1px solid #e2e7e8', borderRadius: 12, padding: 24 }}>
          <small>Page {pageIdx + 1} of {selected.pages.length}</small>
          <h2>{page.title}</h2>
          <p style={{ lineHeight: 1.7 }}>{page.text}</p>

          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button disabled={pageIdx === 0} onClick={() => setPageIdx((p) => p - 1)}>Previous</button>
            <button disabled={pageIdx === selected.pages.length - 1} onClick={() => setPageIdx((p) => p + 1)}>Next</button>
          </div>

          <form onSubmit={askAI} style={{ marginTop: 24, display: 'flex', gap: 8 }}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask BookBridge AI about this book..."
              style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #e2e7e8' }}
            />
            <button type="submit">Ask AI</button>
          </form>
          {answer && <p style={{ marginTop: 12, background: '#e5f4ed', padding: 12, borderRadius: 8 }}>{answer}</p>}
        </main>
      </div>
    </div>
  );
}
