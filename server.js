'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const USERS = {
  janani: { username: 'janani', password: 'reader123', name: 'Janani P.', initials: 'JP', role: 'Reader' },
  nivetha: { username: 'nivetha', password: 'admin123', name: 'Nivetha E.', initials: 'NE', role: 'Admin' }
};
const JWT_SECRET = process.env.JWT_SECRET || 'bookbridge-dev-secret-change-in-prod';
const JWT_EXP_SECONDS = 60 * 60 * 24;
const revokedTokens = new Set();

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  return Buffer.from(str.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64').toString('utf8');
}

function signJwt(payload) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + JWT_EXP_SECONDS }));
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${header}.${body}.${sig}`;
}

function verifyJwt(token) {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(base64UrlDecode(body));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/(?:^|;\s*)bb_token=([^;]+)/);
  return match ? match[1] : null;
}

function getSessionUser(req) {
  const token = extractToken(req);
  const payload = verifyJwt(token);
  if (!payload) return null;
  return { username: payload.sub, name: payload.name, initials: payload.initials, role: payload.role };
}

const DEFAULT_STATE = {
  last: 0,
  pos: { 0: 3, 1: 0, 2: 1, 5: 0, 6: 1 },
  done: [2, 6],
  fav: [0, 3],
  marks: ['0-3', '1-0'],
  notes: [{ id: 0, p: 3, text: 'Try the margin technique while studying.' }],
  high: [],
  added: [],
  hidden: [],
  theme: false,
  goal: 30,
  font: 19,
  sepia: false,
  times: [
    [24, 38, 27, 48, 32, 56, 42],
    [12, 31, 37, 25, 42, 19, 34]
  ]
};

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STATE, null, 2), 'utf8');
  }
}

function readStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function writeStore(state) {
  ensureStore();
  fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 10 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function answerQuestion(book, pageIndex, query, mode) {
  if (!book || !Array.isArray(book.pages) || !book.pages.length) {
    return { answer: null, pageIndex: 0 };
  }
  let p = Math.max(0, Math.min(pageIndex || 0, book.pages.length - 1));
  let answer = null;

  if (mode === 1 || /main idea|summar|this page/i.test(query)) {
    answer = book.pages[p][3] || null;
  } else if (mode === 2 || /at the end|last page/i.test(query)) {
    p = book.pages.length - 1;
    answer = book.pages[p][3] || null;
  } else {
    const stop = new Set([
      'and', 'the', 'this', 'does', 'was', 'what', 'where', 'did', 'that',
      'are', 'why', 'for', 'how', 'can', 'she', 'tell', 'who', 'about',
      'has', 'from', 'her', 'his', 'when', 'with', 'book', 'have', 'page'
    ]);
    const words = (query.toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !stop.has(w));
    let best = 0;
    const order = [p, ...book.pages.map((_, idx) => idx)];
    for (const i of order) {
      const text = (book.pages[i] && book.pages[i][1]) || '';
      for (const s of text.split(/(?<=\.)\s+/)) {
        const tokens = s.toLowerCase().split(/[^a-z]+/);
        const score = words.filter(w => tokens.includes(w)).length;
        if (score > best) {
          best = score;
          p = i;
          answer = `Matching passage — “${s}”`;
        }
      }
    }
  }

  return { answer, pageIndex: p };
}

const DICT_PATH = path.join(DATA_DIR, 'dictionary.json');
let FILE_DICTIONARY = {};
try {
  if (fs.existsSync(DICT_PATH)) {
    FILE_DICTIONARY = JSON.parse(fs.readFileSync(DICT_PATH, 'utf8'));
  }
} catch {}

const DICTIONARY = {
  focus: { pos: 'noun / verb', def: 'The center of interest or activity; to direct one’s attention toward a single task.', ex: 'She kept her focus on drawing the library map.' },
  attention: { pos: 'noun', def: 'Notice taken of someone or something; the mental faculty of concentrating.', ex: 'Attention is easier to protect when the next step is clear.' },
  margin: { pos: 'noun', def: 'The blank space around the text on a page, or an edge/border.', ex: 'She wrote distracting thoughts in the margin.' },
  horizon: { pos: 'noun', def: 'The line at which the earth’s surface and the sky appear to meet.', ex: 'The boat sailed toward the distant horizon.' },
  harbour: { pos: 'noun', def: 'A sheltered place on the coast where ships and boats may moor.', ex: 'The boat left the harbour before dawn.' },
  habit: { pos: 'noun', def: 'A settled or regular tendency or practice, especially one that is hard to give up.', ex: 'Reading two pages with evening tea became a daily habit.' },
  telescope: { pos: 'noun', def: 'An optical instrument designed to make distant objects appear nearer.', ex: 'Even a small telescope can show us starlight from the past.' },
  polaris: { pos: 'noun', def: 'The North Star, located very close to the north celestial pole.', ex: 'Other stars appear to circle Polaris in the night sky.' },
  architect: { pos: 'noun', def: 'A person who designs buildings and advises in their construction.', ex: 'The architect sketched a roof inspired by a banana leaf.' },
  lantern: { pos: 'noun', def: 'A lamp with a transparent case protecting the flame or light, typically with a handle.', ex: 'Ravi stepped onto the platform carrying a lantern.' },
  parcel: { pos: 'noun', def: 'A thing or collection of things wrapped in paper in order to be carried or sent by mail.', ex: 'On the first seat lay a parcel addressed to him.' },
  envelope: { pos: 'noun', def: 'A flat paper container with a sealable flap, used to enclose a letter or document.', ex: 'A letter waited inside a pale green envelope.' },
  pattern: { pos: 'noun', def: 'A repeated decorative design or a regular, intelligible form or sequence.', ex: 'The program learned to associate patterns with fruit labels.' },
  library: { pos: 'noun', def: 'A building or room containing collections of books, periodicals, and sometimes films.', ex: 'She drew a map from the bus stop to the village library.' },
  notebook: { pos: 'noun', def: 'A small book with blank or ruled pages for writing notes.', ex: 'Leela sat beside the window with her notebook.' },
  island: { pos: 'noun', def: 'A piece of land surrounded by water.', ex: 'By sunset he could see the island ahead.' }
};

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-XSS-Protection', '1; mode=block');

  const origin = req.headers.origin;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // API routes
  if (pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, status: 'online' });
  }

  if (pathname === '/api/login' && req.method === 'POST') {
    try {
      const { username, password } = await readBody(req);
      const u = USERS[String(username || '').trim().toLowerCase()];
      if (!u || u.password !== String(password || '')) {
        return sendJson(res, 401, { error: 'Invalid username or password.' });
      }
      const user = { username: u.username, name: u.name, initials: u.initials, role: u.role };
      const token = signJwt({ sub: u.username, name: u.name, initials: u.initials, role: u.role });
      res.setHeader('Set-Cookie', `bb_token=${token}; Path=/; HttpOnly; Max-Age=${JWT_EXP_SECONDS}; SameSite=Lax`);
      return sendJson(res, 200, { token, user });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/logout' && req.method === 'POST') {
    const token = extractToken(req);
    if (token) revokedTokens.add(token);
    res.setHeader('Set-Cookie', 'bb_token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax');
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === '/api/me' && req.method === 'GET') {
    const user = getSessionUser(req);
    if (!user) return sendJson(res, 401, { error: 'Not authenticated' });
    return sendJson(res, 200, { user });
  }

  if (pathname === '/api/state' && req.method === 'GET') {
    return sendJson(res, 200, readStore());
  }

  if (pathname === '/api/state' && req.method === 'PUT') {
    try {
      const body = await readBody(req);
      const current = readStore();
      const next = { ...current, ...body };
      writeStore(next);
      return sendJson(res, 200, next);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/books' && req.method === 'POST') {
    try {
      const { title, author, content } = await readBody(req);
      const cleanTitle = String(title || '').trim();
      const cleanContent = String(content || '').trim();
      if (!cleanTitle || !cleanContent) {
        return sendJson(res, 400, { error: 'Title and content are required.' });
      }
      const state = readStore();
      if (state.added.some(b => b.title.toLowerCase() === cleanTitle.toLowerCase())) {
        return sendJson(res, 409, { error: 'This title is already in your library.' });
      }
      const book = {
        id: Date.now(),
        title: cleanTitle.slice(0, 45),
        author: String(author || '').trim().slice(0, 35) || 'Unknown',
        topic: 'Personal',
        pages: cleanContent.split(/\r?\n\s*\r?\n/).map((p, i) => [`Page ${i + 1}`, p])
      };
      state.added.unshift(book);
      writeStore(state);
      return sendJson(res, 201, { book, state });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/ai/ask' && req.method === 'POST') {
    try {
      const { book, pageIndex, query, mode } = await readBody(req);
      const result = answerQuestion(book, pageIndex, String(query || ''), mode);
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  if (pathname === '/api/dictionary' && req.method === 'GET') {
    const word = (url.searchParams.get('word') || '').trim().toLowerCase();
    if (!word) return sendJson(res, 400, { error: 'Please enter a word.' });
    const entry = DICTIONARY[word] || (FILE_DICTIONARY[word] ? { pos: 'definition', def: FILE_DICTIONARY[word] } : null);
    if (!entry) return sendJson(res, 404, { error: `No definition found for "${word}".` });
    return sendJson(res, 200, { word, ...entry });
  }

  // Static PDF book
  if (req.method === 'GET' && pathname === '/books/dictionary.pdf') {
    const pdfPath = path.join(ROOT, 'books', 'dictionary.pdf');
    fs.readFile(pdfPath, (err, content) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Dictionary PDF not found');
      }
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': content.length });
      res.end(content);
    });
    return;
  }

  // Static frontend
  if (req.method === 'GET' && (pathname === '/' || pathname === '/BookBridge-AI.html' || pathname === '/Leon-Vasari-Archive.html' || pathname === '/Folio-Room.html')) {
    const fileName = pathname === '/Leon-Vasari-Archive.html' ? 'Leon-Vasari-Archive.html' : pathname === '/Folio-Room.html' ? 'Folio-Room.html' : 'BookBridge-AI.html';
    const htmlPath = path.join(ROOT, fileName);
    fs.readFile(htmlPath, 'utf8', (err, content) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Failed to load BookBridge-AI.html');
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(content);
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`BookBridge AI server running at http://localhost:${PORT}`);
});
