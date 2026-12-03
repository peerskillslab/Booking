const express = require('express');
const { getPool } = require('../db/database');
const { authenticate, requireAuth } = require('../middleware/authenticate');
const { newId } = require('../utils');

// Interne Stellenausschreibungen. Lesen nur mit Login, verwalten nur Admins
// mit der Zusatzberechtigung «Jobs» (users.can_manage_jobs).
const router = express.Router();
router.use(authenticate);
router.use(requireAuth);

const canManage = (user) => user && user.role === 'admin' && !!user.can_manage_jobs;

function requireJobManager(req, res, next) {
  if (!canManage(req.user)) return res.status(403).json({ error: 'forbidden' });
  next();
}

// Heute in der Schweiz als "YYYY-MM-DD" (en-CA formatiert genau so)
function todayZurich() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Zurich' }).format(new Date());
}

// Sichtbar für alle eingeloggten Personen: veröffentlicht und Frist nicht vorbei
const VISIBLE = `status = 'published' AND (deadline IS NULL OR deadline = '' OR deadline >= $1)`;

const TEXT_FIELDS = { title: 200, pensum: 100, salary: 100, description: 20000 };

// Prüft und bereinigt die erlaubten Felder → { data } oder { error }
function cleanInput(body, { partial }) {
  const data = {};
  for (const [key, max] of Object.entries(TEXT_FIELDS)) {
    if (body[key] === undefined) continue;
    if (body[key] !== null && typeof body[key] !== 'string') return { error: 'invalid_value' };
    const v = (body[key] || '').trim();
    if (v.length > max) return { error: 'too_long' };
    data[key] = v;
  }
  if (body.deadline !== undefined) {
    const v = body.deadline || '';
    if (v) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
      const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      if (!m || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return { error: 'invalid_deadline' };
    }
    data.deadline = v || null;
  }
  if (body.status !== undefined) {
    if (!['published', 'draft'].includes(body.status)) return { error: 'invalid_status' };
    data.status = body.status;
  }
  if ((!partial || data.title !== undefined) && !data.title) return { error: 'title_required' };
  return { data };
}

// GET /api/jobs  — eingeloggte Personen. ?all=1 für Berechtigte: auch Entwürfe und abgelaufene.
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const all = req.query.all === '1' && canManage(req.user);
    const order = `ORDER BY (deadline IS NULL OR deadline = ''), deadline, created_date DESC`;
    const result = all
      ? await pool.query(`SELECT * FROM jobs ${order}`)
      : await pool.query(`SELECT * FROM jobs WHERE ${VISIBLE} ${order}`, [todayZurich()]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/jobs/:id
router.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = canManage(req.user)
      ? await pool.query('SELECT * FROM jobs WHERE id = $1', [req.params.id])
      : await pool.query(`SELECT * FROM jobs WHERE id = $2 AND ${VISIBLE}`, [todayZurich(), req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'not_found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/jobs
router.post('/', requireJobManager, async (req, res) => {
  const { data, error } = cleanInput(req.body || {}, { partial: false });
  if (error) return res.status(400).json({ error });
  try {
    const pool = getPool();
    const result = await pool.query(
      `INSERT INTO jobs (id, title, description, pensum, salary, deadline, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [newId(), data.title, data.description || '', data.pensum || '', data.salary || '',
        data.deadline || null, data.status || 'published', req.user.email]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/jobs/:id
router.patch('/:id', requireJobManager, async (req, res) => {
  const { data, error } = cleanInput(req.body || {}, { partial: true });
  if (error) return res.status(400).json({ error });
  const keys = Object.keys(data);
  try {
    const pool = getPool();
    if (keys.length === 0) {
      const current = await pool.query('SELECT * FROM jobs WHERE id = $1', [req.params.id]);
      if (!current.rows[0]) return res.status(404).json({ error: 'not_found' });
      return res.json(current.rows[0]);
    }
    const sets = keys.map((k, i) => `${k} = $${i + 1}`);
    sets.push(`updated_date = to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`);
    const result = await pool.query(
      `UPDATE jobs SET ${sets.join(', ')} WHERE id = $${keys.length + 1} RETURNING *`,
      [...keys.map((k) => data[k]), req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'not_found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/jobs/:id
router.delete('/:id', requireJobManager, async (req, res) => {
  try {
    const result = await getPool().query('DELETE FROM jobs WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'not_found' });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
