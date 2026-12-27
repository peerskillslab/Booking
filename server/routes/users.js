const express = require('express');
const { getPool } = require('../db/database');
const { authenticate, requireAuth, requireAuthAllowUnverified, requireRole } = require('../middleware/authenticate');
const { parseSort, buildUpdate, courseStart, sanitizeUser: sanitize } = require('../utils');

const router = express.Router();
router.use(authenticate);

// GET /api/entities/users  — admin only
router.get('/', requireRole('admin'), async (req, res) => {
  try {
    const pool = getPool();
    const sort = parseSort(req.query.sort, ['created_date','email','role']) || { col: 'created_date', dir: 'DESC' };
    const limit = Math.min(parseInt(req.query.limit) || 500, 1000);
    // categories: Kursrechte der Person (nur für Tutor:innen relevant)
    const result = await pool.query(
      `SELECT u.*,
         COALESCE(array_agg(t.category ORDER BY t.category) FILTER (WHERE t.category IS NOT NULL), '{}') AS categories
       FROM users u LEFT JOIN tutor_categories t ON t.user_id = u.id
       GROUP BY u.id ORDER BY u.${sort.col} ${sort.dir} LIMIT $1`,
      [limit]
    );
    res.json(result.rows.map(sanitize));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/entities/users/:id  — admin or own profile
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    if (req.params.id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'forbidden' });
    }
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: 'not_found' });
    res.json(sanitize(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/entities/users/:id  — admin only (for role changes)
router.patch('/:id', requireRole('admin'), async (req, res) => {
  try {
    const pool = getPool();
    const resultSelect = await pool.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
    const user = resultSelect.rows[0];
    if (!user) return res.status(404).json({ error: 'not_found' });

    if (req.body.role !== undefined && !['admin', 'tutor', 'student'].includes(req.body.role)) {
      return res.status(400).json({ error: 'ungültige Rolle' });
    }
    if (req.body.studienjahr !== undefined) {
      const year = Number(req.body.studienjahr);
      if (!Number.isInteger(year) || year < 1 || year > 6) {
        return res.status(400).json({ error: 'studienjahr muss zwischen 1 und 6 liegen' });
      }
    }

    // Ohne Admin gäbe es keinen Weg zurück in die Verwaltung. Bisher war nur
    // das Löschen geschützt, nicht der Rollenwechsel.
    if (req.body.role !== undefined && req.body.role !== 'admin' && user.role === 'admin') {
      const admins = await pool.query(`SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin'`);
      if (admins.rows[0].n <= 1) return res.status(409).json({ error: 'last_admin' });
    }

    // Zusatzberechtigung «Inhalte bearbeiten»: Nur wer sie selbst hat, darf sie
    // vergeben oder entziehen, sonst könnte sich jede Admin-Person selbst
    // berechtigen. Sie gilt nur für Admins und entfällt mit der Admin-Rolle.
    const body = { ...req.body };
    if (body.can_edit_content !== undefined) {
      if (typeof body.can_edit_content !== 'boolean') {
        return res.status(400).json({ error: 'invalid_value' });
      }
      if (!req.user.can_edit_content) return res.status(403).json({ error: 'forbidden' });
      if (user.role !== 'admin') return res.status(400).json({ error: 'not_admin' });
    }
    if (body.can_manage_jobs !== undefined) {
      if (typeof body.can_manage_jobs !== 'boolean') {
        return res.status(400).json({ error: 'invalid_value' });
      }
      if (!req.user.can_manage_jobs) return res.status(403).json({ error: 'forbidden' });
      if (user.role !== 'admin') return res.status(400).json({ error: 'not_admin' });
    }
    if (body.role !== undefined && body.role !== 'admin') {
      body.can_edit_content = false;
      body.can_manage_jobs = false;
    }

    // Mindestens eine berechtigte Person muss bleiben, sonst kann niemand mehr
    // Inhalte bearbeiten oder die Berechtigung neu vergeben.
    if (body.can_edit_content === false && user.can_edit_content) {
      const holders = await pool.query(
        `SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin' AND can_edit_content = TRUE`
      );
      if (holders.rows[0].n <= 1) return res.status(409).json({ error: 'last_content_editor' });
    }

    if (body.can_manage_jobs === false && user.can_manage_jobs) {
      const holders = await pool.query(
        `SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin' AND can_manage_jobs = TRUE`
      );
      if (holders.rows[0].n <= 1) return res.status(409).json({ error: 'last_job_manager' });
    }

    const { setClause, values, nextParam } = buildUpdate(body, ['role', 'full_name', 'studienjahr', 'can_edit_content', 'can_manage_jobs']);
    if (!setClause) return res.json(sanitize(user));
    values.push(req.params.id);

    const resultFinal = await pool.query(
      `UPDATE users SET ${setClause} WHERE id = $${nextParam} RETURNING *`,
      values
    );
    res.json(sanitize(resultFinal.rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/entities/users/:id/categories  — Admin. Ersetzt die Kursrechte
// einer Person. Body: { categories: ["CST Abdomen", ...] }
router.put('/:id/categories', requireRole('admin'), async (req, res) => {
  const list = req.body && req.body.categories;
  if (!Array.isArray(list) || list.length > 500 || !list.every((c) => typeof c === 'string')) {
    return res.status(400).json({ error: 'invalid_categories' });
  }
  const categories = [...new Set(list)];
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const user = await client.query('SELECT id FROM users WHERE id = $1', [req.params.id]);
    if (!user.rows[0]) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'not_found' });
    }
    const known = await client.query('SELECT name FROM course_categories WHERE name = ANY($1)', [categories]);
    if (known.rows.length !== categories.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'unknown_category' });
    }
    await client.query('DELETE FROM tutor_categories WHERE user_id = $1', [req.params.id]);
    if (categories.length > 0) {
      await client.query(
        'INSERT INTO tutor_categories (user_id, category) SELECT $1, unnest($2::text[])',
        [req.params.id, categories]
      );
    }
    await client.query('COMMIT');
    res.json({ categories: categories.sort() });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

// DELETE /api/entities/users/:id  — own account or admin
// Auch unbestätigte Konten dürfen sich selbst löschen
router.delete('/:id', requireAuthAllowUnverified, async (req, res) => {
  const pool = getPool();
  try {
    if (req.params.id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'forbidden' });
    }

    const target = await pool.query('SELECT email, role FROM users WHERE id = $1', [req.params.id]);
    if (!target.rows[0]) return res.status(404).json({ error: 'not_found' });

    // Ohne verbleibenden Admin gäbe es keinen Weg zurück in die Verwaltung.
    if (target.rows[0].role === 'admin') {
      const admins = await pool.query(`SELECT COUNT(*)::int AS n FROM users WHERE role = 'admin'`);
      if (admins.rows[0].n <= 1) return res.status(409).json({ error: 'last_admin' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Buchungen für Kurse, die noch nicht begonnen haben, freigeben: Der Platz
      // wird wieder frei. Buchungen vergangener Kurse bleiben anonymisiert stehen,
      // damit Teilnehmerzahlen und Statistiken stimmen.
      const email = target.rows[0].email;
      const own = await client.query(
        `SELECT b.id, b.status, b.course_id, c.date, c.time
           FROM bookings b JOIN courses c ON c.id = b.course_id
          WHERE b.user_email = $1`,
        [email]
      );
      const now = Date.now();
      for (const b of own.rows) {
        const start = courseStart(b.date, b.time);
        if (start && start.getTime() > now) {
          await client.query('DELETE FROM bookings WHERE id = $1', [b.id]);
          if (b.status === 'confirmed') {
            await client.query(
              'UPDATE courses SET current_participants = GREATEST(0, current_participants - 1) WHERE id = $1',
              [b.course_id]
            );
          }
        }
      }
      const anon = `geloescht-${req.params.id}@konto.invalid`;
      await client.query(
        `UPDATE bookings SET user_email = $1, user_name = 'Gelöschtes Konto', notes = NULL,
                created_by = CASE WHEN created_by = $2 THEN $1 ELSE created_by END
          WHERE user_email = $2`,
        [anon, email]
      );
      await client.query('DELETE FROM users WHERE id = $1', [req.params.id]);

      await client.query('COMMIT');
      res.json({ ok: true });
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch {}
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
