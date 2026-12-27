const jwt = require('jsonwebtoken');
const { getPool } = require('../db/database');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('FATAL: JWT_SECRET ist in Produktion nicht gesetzt. Server startet nicht.');
  process.exit(1);
}

const JWT_SECRET = process.env.JWT_SECRET || 'peerskills-dev-secret-change-in-production';

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const pool = getPool();
    // Note: This is synchronous middleware, but we need to fetch from async pool
    // For now, we'll use a workaround: store pool reference in req and fetch user later if needed
    // But since authenticate is called on every request, we need to make it async
    pool.query('SELECT * FROM users WHERE id = $1', [payload.sub])
      .then(result => {
        const user = result.rows[0] || null;
        // Nach einem Passwortwechsel sind ältere Logins ungültig (siehe users.token_version)
        req.user = user && (payload.tv || 0) === (user.token_version || 0) ? user : null;
        next();
      })
      .catch(() => {
        req.user = null;
        next();
      });
  } catch {
    req.user = null;
    next();
  }
}

// Konten mit unbestätigter Mailadresse dürfen nichts ausser ihr Profil lesen,
// den Code eingeben oder das Konto löschen (requireAuthAllowUnverified).
const notVerified = (user) => user.email_verified === false;

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'auth_required' });
  if (notVerified(req.user)) return res.status(403).json({ error: 'email_not_verified' });
  next();
}

function requireAuthAllowUnverified(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'auth_required' });
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'auth_required' });
    if (notVerified(req.user)) return res.status(403).json({ error: 'email_not_verified' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'forbidden' });
    next();
  };
}

module.exports = { authenticate, requireAuth, requireAuthAllowUnverified, requireRole, JWT_SECRET };
