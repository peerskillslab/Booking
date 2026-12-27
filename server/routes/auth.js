const express = require('express');
const { createHash } = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const { getPool } = require('../db/database');
const { authenticate, requireAuthAllowUnverified, JWT_SECRET } = require('../middleware/authenticate');
const { newId, buildUpdate, sanitizeUser: sanitize } = require('../utils');
const { sendResetEmail } = require('../emailService');
const { sendVerificationCode, checkVerificationCode } = require('../emailVerification');

const router = express.Router();

// Rate-Limits. Früher teilten sich alle Auth-Endpunkte einen Zähler von 10
// Versuchen pro IP. Im Uni-WLAN teilen sich viele Studierende eine öffentliche
// IP, dann sperrten 10 Fehlversuche irgendeiner Person alle aus.
const WINDOW_MS = 15 * 60 * 1000;
const limiterDefaults = {
  windowMs: WINDOW_MS,
  standardHeaders: false,
  legacyHeaders: false,
  message: { error: 'too_many_attempts' },
};
const emailOf = (req) => String(req.body?.email || '').toLowerCase().trim();

// Login: pro IP *und* E-Mail. Passwortraten für ein Konto bleibt gebremst,
// andere Personen im selben Netz sind nicht betroffen.
const loginLimiter = rateLimit({
  ...limiterDefaults,
  limit: 10,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${emailOf(req)}`,
});
// Registrierung und Passwort-vergessen: pro IP, mit Spielraum für ein ganzes Netz.
const accountLimiter = rateLimit({ ...limiterDefaults, limit: 30 });
// Passwort vergessen zusätzlich pro Adresse: höchstens 3 Mails pro Stunde, damit
// niemand ein fremdes Postfach zumüllen kann.
const resetMailLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: (req) => `reset:${emailOf(req)}`,
});
// Neue Mailadresse im Profil: höchstens 3 pro Stunde und Konto. Jeder Wechsel
// schickt einen Code an die neue Adresse, sonst liessen sich fremde Postfächer zumüllen.
const emailChangeLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 60 * 60 * 1000,
  limit: 3,
  keyGenerator: (req) => `email:${req.user?.id || ipKeyGenerator(req.ip)}`,
});
function limitEmailChange(req, res, next) {
  const newEmail = String(req.body?.email ?? '').toLowerCase().trim();
  if (!req.user || !newEmail || newEmail === req.user.email) return next();
  return emailChangeLimiter(req, res, next);
}

// Bestätigungscode: Eingabe und erneutes Senden pro Konto
const verifyLimiter = rateLimit({
  ...limiterDefaults,
  limit: 20,
  keyGenerator: (req) => `verify:${req.user?.id || ipKeyGenerator(req.ip)}`,
});
const resendLimiter = rateLimit({
  ...limiterDefaults,
  windowMs: 60 * 60 * 1000,
  limit: 10,
  keyGenerator: (req) => `resend:${req.user?.id || ipKeyGenerator(req.ip)}`,
});
// Passwort zurücksetzen: Token sind 128 Bit zufällig, Raten ist aussichtslos.
const resetLimiter = rateLimit({ ...limiterDefaults, limit: 30 });
// Passwortwechsel im Profil: pro angemeldetem Konto (Raten von current_password).
const passwordChangeLimiter = rateLimit({
  ...limiterDefaults,
  limit: 10,
  keyGenerator: (req) => `user:${req.user?.id || ipKeyGenerator(req.ip)}`,
});

// Nur Passwortwechsel drosseln — sonst würde jedes Profil-Speichern auf das
// gleiche Kontingent einzahlen. Ziel ist das Raten von current_password.
function limitPasswordChange(req, res, next) {
  if (!req.body || !req.body.password) return next();
  return passwordChangeLimiter(req, res, next);
}

// Parse JWT on all auth routes so req.user is populated for /me
router.use(authenticate);
const TOKEN_TTL = '7d';

// Reset-Token wird nur als Hash gespeichert — ein DB- oder Backup-Leck
// erlaubt sonst die Übernahme jedes Kontos mit offenem Reset.
function hashResetToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function makeToken(user) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role, tv: user.token_version || 0 }, JWT_SECRET, {
    expiresIn: TOKEN_TTL,
  });
}

// Unsichtbare Bot-Falle: Das Formular holt beim Öffnen ein signiertes
// Zeitstempel-Token. Die Registrierung braucht es, und es muss mindestens
// REGISTER_MIN_MS alt sein (Menschen brauchen länger zum Ausfüllen).
// Dazu ein verstecktes Feld («website»), das nur Bots ausfüllen.
const REGISTER_MIN_MS = 3000;
const REGISTER_TOKEN_TTL = '2h';

// GET /api/auth/register-token
router.get('/register-token', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ token: jwt.sign({ purpose: 'register', t: Date.now() }, JWT_SECRET, { expiresIn: REGISTER_TOKEN_TTL }) });
});

function looksLikeBot(body) {
  if (String(body.website || '').trim() !== '') return true;
  try {
    const payload = jwt.verify(String(body.form_token || ''), JWT_SECRET);
    if (payload.purpose !== 'register') return true;
    return Date.now() - Number(payload.t) < REGISTER_MIN_MS;
  } catch {
    return true;
  }
}

// POST /api/auth/register
router.post('/register', accountLimiter, async (req, res) => {
  try {
    const { email, password, full_name, studienjahr } = req.body;
    if (looksLikeBot(req.body)) return res.status(400).json({ error: 'registration_failed' });
    if (!email || !password) return res.status(400).json({ error: 'email und password erforderlich' });
    if (password.length < 8) return res.status(400).json({ error: 'password must be at least 8 characters' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase().trim())) {
      return res.status(400).json({ error: 'invalid email format' });
    }
    const year = Number(studienjahr ?? 1);
    if (!Number.isInteger(year) || year < 1 || year > 6) {
      return res.status(400).json({ error: 'studienjahr muss zwischen 1 und 6 liegen' });
    }

    const pool = getPool();
    const existingResult = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    if (existingResult.rows.length > 0) return res.status(409).json({ error: 'email_already_registered' });

    const hash = await bcrypt.hash(password, 10);
    const id = newId();
    await pool.query(
      'INSERT INTO users (id, email, password_hash, full_name, role, studienjahr, email_verified) VALUES ($1, $2, $3, $4, $5, $6, FALSE)',
      [id, email.toLowerCase().trim(), hash, full_name || '', 'student', year]
    );

    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    const user = userResult.rows[0];
    // Fehlt die Mail, kann man sie auf der Bestätigungsseite erneut anfordern
    await sendVerificationCode(user, { force: true });
    res.json({ token: makeToken(user), user: sanitize(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email und password erforderlich' });

    const pool = getPool();
    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = userResult.rows[0];
    if (!user || !user.password_hash) return res.status(401).json({ error: 'invalid_credentials' });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'invalid_credentials' });

    // categories mitliefern, damit das Frontend die Kursrechte ohne Neuladen kennt
    const cats = await pool.query('SELECT category FROM tutor_categories WHERE user_id = $1 ORDER BY category', [user.id]);
    res.json({ token: makeToken(user), user: { ...sanitize(user), categories: cats.rows.map((r) => r.category) } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuthAllowUnverified, async (req, res) => {
  try {
    // categories: Kursrechte (welche Kategorien die Person ausschreiben darf)
    const result = await getPool().query(
      'SELECT category FROM tutor_categories WHERE user_id = $1 ORDER BY category',
      [req.user.id]
    );
    res.json({ ...sanitize(req.user), categories: result.rows.map((r) => r.category) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/auth/me
router.patch('/me', limitPasswordChange, requireAuthAllowUnverified, limitEmailChange, async (req, res) => {
  try {
    const pool = getPool();
    const { full_name, studienjahr, password, current_password, email } = req.body;

    // If changing password, require and verify current password
    if (password) {
      // Gleiche Mindestlänge wie bei Registrierung und Passwort-Reset
      if (typeof password !== 'string' || password.length < 8) {
        return res.status(400).json({ error: 'password must be at least 8 characters' });
      }
      if (!current_password) {
        return res.status(400).json({ error: 'current_password required to change password' });
      }

      const userResult = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
      const user = userResult.rows[0];
      const isValid = await bcrypt.compare(current_password, user.password_hash);

      if (!isValid) {
        return res.status(401).json({ error: 'current_password is incorrect' });
      }
    }

    // If changing email, validate format and uniqueness
    if (email !== undefined) {
      const trimmedEmail = String(email).toLowerCase().trim();
      // Neue Login-Adresse nur mit dem aktuellen Passwort: Sonst könnte jemand an
      // einem fremden, eingeloggten Gerät das Konto übernehmen.
      if (trimmedEmail !== req.user.email) {
        if (!current_password) {
          return res.status(400).json({ error: 'current_password required to change email' });
        }
        const pw = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
        if (!(await bcrypt.compare(String(current_password), pw.rows[0].password_hash))) {
          return res.status(401).json({ error: 'current_password is incorrect' });
        }
      }
      if (!trimmedEmail) {
        return res.status(400).json({ error: 'email is required' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        return res.status(400).json({ error: 'invalid email format' });
      }
      // Check uniqueness
      const existing = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [trimmedEmail, req.user.id]);
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'email_taken' });
      }
    }

    if (studienjahr !== undefined) {
      const year = Number(studienjahr);
      if (!Number.isInteger(year) || year < 1 || year > 6) {
        return res.status(400).json({ error: 'studienjahr muss zwischen 1 und 6 liegen' });
      }
    }

    const updates = {};
    if (full_name !== undefined) updates.full_name = full_name;
    if (studienjahr !== undefined) updates.studienjahr = studienjahr;
    if (password) {
      updates.password_hash = await bcrypt.hash(password, 10);
      // Alle anderen Logins (andere Geräte, fremde Sitzungen) abmelden
      updates.token_version = (req.user.token_version || 0) + 1;
    }
    if (email !== undefined) updates.email = email.toLowerCase().trim();
    const emailChanged = email !== undefined && updates.email !== req.user.email;
    // Neue Adresse muss wieder bestätigt werden
    if (emailChanged) updates.email_verified = false;

    if (Object.keys(updates).length === 0) return res.json(sanitize(req.user));

    const { setClause, values, nextParam } = buildUpdate(updates, ['full_name', 'studienjahr', 'password_hash', 'email', 'email_verified', 'token_version']);
    values.push(req.user.id);

    // Die Mailadresse steht auch in Buchungen, Kursen und Vorlagen. Alles in
    // einer Transaktion, sonst verliert eine Tutor:in nach einer Adressänderung
    // ihre Kurse («Meine Kurse» leer, keine Bearbeitungsrechte).
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`UPDATE users SET ${setClause} WHERE id = $${nextParam}`, values);
      if (email !== undefined && updates.email !== req.user.email) {
        const params = [updates.email, req.user.email];
        await client.query('UPDATE bookings SET user_email = $1 WHERE user_email = $2', params);
        await client.query('UPDATE bookings SET created_by = $1 WHERE created_by = $2', params);
        await client.query('UPDATE course_feedbacks SET user_email = $1 WHERE user_email = $2', params);
        await client.query('UPDATE courses SET instructor_email = $1 WHERE instructor_email = $2', params);
        await client.query('UPDATE courses SET created_by = $1 WHERE created_by = $2', params);
        await client.query('UPDATE course_templates SET created_by = $1 WHERE created_by = $2', params);
      }
      await client.query('COMMIT');
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch {}
      throw err;
    } finally {
      client.release();
    }

    const updatedResult = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
    const updated = updatedResult.rows[0];
    if (emailChanged) await sendVerificationCode(updated, { force: true });
    // Nach einem Passwortwechsel ist der bisherige Login ungültig: neuen mitgeben
    res.json(password ? { ...sanitize(updated), token: makeToken(updated) } : sanitize(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', accountLimiter, resetMailLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'email erforderlich' });

    const pool = getPool();
    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = userResult.rows[0];

    if (user) {
      await pool.query(
        'DELETE FROM password_reset_tokens WHERE user_id = $1 AND used_at IS NULL',
        [user.id]
      );
      const token = newId();
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
      await pool.query(
        'INSERT INTO password_reset_tokens (id, user_id, token, expires_at) VALUES ($1, $2, $3, $4)',
        [newId(), user.id, hashResetToken(token), expiresAt.toISOString()]
      );
      // Basis-URL: explizit konfiguriert, in Produktion aus dem Request ableiten
      // (hinter Azure Container Apps Ingress liefert x-forwarded-proto https),
      // lokal das Vite-Frontend auf 5173 (API läuft separat auf 3001)
      const requestOrigin = `${req.get('x-forwarded-proto') || req.protocol}://${req.get('host')}`;
      const appBaseUrl = process.env.APP_BASE_URL
        || (process.env.NODE_ENV === 'production' ? requestOrigin : 'http://localhost:5173');
      try {
        await sendResetEmail(user.email, token, appBaseUrl);
      } catch (mailErr) {
        console.error('Reset-Mail fehlgeschlagen:', mailErr.message);
      }
    }

    // Immer 200 – kein Hinweis ob E-Mail existiert
    res.json({ message: 'Falls diese E-Mail-Adresse registriert ist, erhältst du in Kürze einen Link.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/verify-email  { code }
router.post('/verify-email', requireAuthAllowUnverified, verifyLimiter, async (req, res) => {
  try {
    if (req.user.email_verified) return res.json(sanitize(req.user));
    const result = await checkVerificationCode(req.user.id, req.body?.code);
    if (result.error) return res.status(400).json({ error: result.error });
    const updated = (await getPool().query('SELECT * FROM users WHERE id = $1', [req.user.id])).rows[0];
    res.json(sanitize(updated));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', requireAuthAllowUnverified, resendLimiter, async (req, res) => {
  try {
    if (req.user.email_verified) return res.json({ ok: true, already: true });
    const result = await sendVerificationCode(req.user);
    if (result.error === 'resend_too_soon') return res.status(429).json(result);
    if (result.error) return res.status(502).json(result);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', resetLimiter, async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ error: 'token und password erforderlich' });
    if (password.length < 8) return res.status(400).json({ error: 'password must be at least 8 characters' });

    const pool = getPool();
    // Prüfen und Entwerten in einem Statement: zwei parallele Requests kämen
    // sonst beide an der Einmal-Prüfung vorbei.
    const claim = await pool.query(`
      UPDATE password_reset_tokens SET used_at = NOW()
      WHERE token = $1 AND used_at IS NULL AND expires_at > NOW()
      RETURNING user_id
    `, [hashResetToken(token)]);

    if (claim.rows.length === 0) {
      return res.status(400).json({ error: 'Ungültiger, abgelaufener oder bereits verwendeter Link.' });
    }

    const hash = await bcrypt.hash(password, 10);
    // Wer den Link aus der Mail nutzt, hat Zugriff auf das Postfach: Adresse gilt als bestätigt
    // Neues Passwort meldet alle bestehenden Logins ab (token_version)
    await pool.query(
      'UPDATE users SET password_hash = $1, email_verified = TRUE, token_version = token_version + 1 WHERE id = $2',
      [hash, claim.rows[0].user_id]
    );

    res.json({ message: 'Passwort erfolgreich geändert.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
