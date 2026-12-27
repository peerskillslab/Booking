try {
  require('dotenv').config();
} catch {
  // Keine .env-Datei: in Produktion normal
}

const express = require('express');
const cors = require('cors');
const compression = require('compression');
const path = require('path');
const fs = require('fs');
const { initDb } = require('./db/database');

const app = express();
const PORT = process.env.PORT || 3001;

// Hinter dem Azure-Container-Apps-Ingress kommt jede Anfrage von der Envoy-IP.
// Ohne trust proxy teilen sich alle Nutzer:innen einen Rate-Limit-Eimer.
app.set('trust proxy', 1);

// Die App ruft die API von der eigenen Adresse auf (gleicher Ursprung, kein CORS
// nötig). Fremde Webseiten dürfen sie nicht aus dem Browser heraus aufrufen.
// Erlaubt sind nur die lokale Entwicklung und zusätzlich CORS_ORIGINS (kommagetrennt).
const extraOrigins = (process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean);
const apiCors = cors({
  origin: (origin, cb) => {
    if (!origin) return cb(null, true);                                       // gleicher Ursprung / curl
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
    if (extraOrigins.includes(origin)) return cb(null, true);
    cb(null, false);                                                          // ohne CORS-Header: Browser blockiert
  },
  credentials: true,
});

app.disable('x-powered-by');
// Grundlegende Sicherheits-Header für alle Antworten
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');               // nur die eigene Vorschau darf einbetten
  // Nur Skripte der eigenen Seite. Schriften von Google Fonts, Bilder auch von
  // anderen https-Adressen (Kursbilder). Inline-Styles braucht React/Radix.
  res.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https:",
    "connect-src 'self'",
    "frame-src 'self'",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; '));
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  next();
});

// gzip für alle Antworten: JavaScript und JSON schrumpfen damit auf rund ein Viertel.
app.use(compression());
app.use(express.json());

// --- Health Check (schnell, blockiert nicht) ---
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// --- API Routes (mit CORS) ---
app.use('/api/auth',                      apiCors, require('./routes/auth'));
app.use('/api/entities/courses',          apiCors, require('./routes/courses'));
app.use('/api/entities/bookings',         apiCors, require('./routes/bookings'));
app.use('/api/entities/users',            apiCors, require('./routes/users'));
app.use('/api/entities/coursetemplates',  apiCors, require('./routes/courseTemplates'));
app.use('/api/entities/monthlystatshots', apiCors, require('./routes/monthlyStats'));
app.use('/api/content',                   apiCors, require('./routes/content'));
app.use('/api/categories',                apiCors, require('./routes/categories'));
app.use('/api/images',                   apiCors, require('./routes/images'));
app.use('/api/jobs',                     apiCors, require('./routes/jobs'));

// --- JSON 404 for unknown /api/* routes ---
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'not_found', message: 'API endpoint not found' });
});

// --- JSON error handler: ohne ihn liefert Express HTML statt der überall
// sonst genutzten { error } -Form (z.B. bei ungültigem JSON im Body). ---
app.use('/api', (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'invalid_json' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'too_large' });
  }
  console.error(err);
  res.status(err.status || 500).json({ error: 'Internal server error' });
});

// --- Statische Frontend-Dateien (kein CORS nötig) ---
const DIST = path.join(__dirname, 'public');

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, {
    setHeaders(res, filePath) {
      if (filePath.includes(`${path.sep}assets${path.sep}`)) {
        // Vite hängt einen Inhalts-Hash an den Dateinamen: Diese Dateien ändern sich nie.
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (filePath.endsWith('.html')) {
        // index.html immer neu prüfen, damit ein Deploy sofort ankommt.
        res.setHeader('Cache-Control', 'no-cache');
      } else {
        // Fotos, Logos: einen Tag zwischenspeichern.
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  }));
  // Seitenaufrufe der App bekommen index.html. Fehlende Dateien (z. B. ein
  // gelöschtes Foto) antworten mit 404 statt mit der HTML-Seite.
  app.get('*', (req, res) => {
    if (path.extname(req.path)) return res.status(404).end();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(DIST, 'index.html'));
  });
} else {
  console.warn('Frontend fehlt unter', DIST);
  app.get('/', (req, res) => res.send('Frontend not found'));
}

// --- Start ---
initDb(); // läuft im Hintergrund, blockiert den Start nicht
require('./reminders').startReminders();
require('./cleanup').startCleanup();
app.listen(PORT, () => {
  console.log(`PeerSkills Server läuft auf http://localhost:${PORT}`);
});
