const express = require('express');
const { getPool } = require('../db/database');
const { authenticate, requireAuth, requireRole } = require('../middleware/authenticate');
const { canReadCourse, canWriteCourse, canDeleteCourse, canUseCategory } = require('../middleware/authorize');
const { newId, parseSort, buildWhere, buildUpdate, isSafeImageUrl } = require('../utils');

const router = express.Router();
router.use(authenticate);

const ALLOWED_COLS = [
  'id','title','description','short_description','category','instructor','instructor_email',
  'date','time','duration_minutes','max_participants','current_participants',
  'location','image_url','level','status','kurs_nr','created_by','created_date',
];
const ALLOWED_SORT = ['created_date','date','title','status'];
const COURSE_STATUSES = ['active', 'cancelled', 'completed', 'draft'];

function isValidMax(n) {
  return Number.isInteger(n) && n >= 1 && n <= 500;
}

// Die Kursliste ist öffentlich. Ohne Login gibt es keinen Grund, die
// E-Mail-Adressen der Tutor:innen mitzuliefern.
function stripContactData(user, course) {
  if (user) return course;
  const { created_by, instructor_email, ...rest } = course;
  return rest;
}

/**
 * Ermittelt die Kontaktadresse zur Tutor:in eines Kurses.
 *
 * instructor ist ein Anzeigename. Wird er geändert, muss die Adresse
 * mitwandern — sonst gehen "Tutor kontaktieren"-Mails weiter an die zuvor
 * eingetragene Person. Eine vom Client mitgeschickte Adresse hat Vorrang,
 * wird aber gegen die Nutzertabelle geprüft; sonst wird über den Namen
 * aufgelöst.
 */
async function resolveInstructorEmail(pool, instructor, candidateEmail) {
  if (candidateEmail) {
    const byEmail = await pool.query(
      'SELECT email FROM users WHERE email = $1', [String(candidateEmail).toLowerCase().trim()]
    );
    if (byEmail.rows[0]) return byEmail.rows[0].email;
  }
  if (!instructor) return null;
  const byName = await pool.query(
    'SELECT email FROM users WHERE full_name = $1 ORDER BY created_date ASC LIMIT 1', [instructor]
  );
  return byName.rows[0]?.email ?? null;
}

// GET /api/entities/courses
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const sort = parseSort(req.query.sort, ALLOWED_SORT) || { col: 'created_date', dir: 'DESC' };
    const { conditions, values } = buildWhere(req.query, ALLOWED_COLS);

    // ids=a,b,c: nur diese Kurse (z. B. die gebuchten in «Meine Buchungen»),
    // statt jedes Mal alle Kurse aller Zeiten zu laden.
    if (typeof req.query.ids === 'string') {
      const ids = req.query.ids.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 500);
      values.push(ids);
      conditions.push(`id = ANY($${values.length})`);
    }

    let sql = `SELECT * FROM courses`;
    if (conditions.length) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }
    sql += ` ORDER BY ${sort.col} ${sort.dir}`;

    const result = await pool.query(sql, values);
    // Apply RLS filter: only return rows the user is allowed to see
    const visible = result.rows
      .filter(c => canReadCourse(req.user, c))
      .map(c => stripContactData(req.user, c));
    res.json(visible);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/entities/courses/:id
router.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query('SELECT * FROM courses WHERE id = $1', [req.params.id]);
    const course = result.rows[0];
    if (!course) return res.status(404).json({ error: 'not_found' });
    if (!canReadCourse(req.user, course)) return res.status(403).json({ error: 'forbidden' });
    res.json(stripContactData(req.user, course));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/entities/courses
router.post('/', requireAuth, requireRole('tutor', 'admin'), async (req, res) => {
  try {
    const pool = getPool();
    const { title, category, date, max_participants, ...rest } = req.body;
    if (!title || !category || !date || !max_participants) {
      return res.status(400).json({ error: 'title, category, date, max_participants sind erforderlich' });
    }
    const maxParticipants = Number(max_participants);
    if (!isValidMax(maxParticipants)) {
      return res.status(400).json({ error: 'max_participants muss zwischen 1 und 500 liegen' });
    }
    if (rest.status !== undefined && !COURSE_STATUSES.includes(rest.status)) {
      return res.status(400).json({ error: 'invalid_status' });
    }
    if (!(await canUseCategory(req.user, category))) {
      return res.status(403).json({ error: 'category_forbidden' });
    }
    if (!isSafeImageUrl(rest.image_url)) return res.status(400).json({ error: 'invalid_image_url' });
    // Tutor:innen schreiben immer in eigenem Namen aus. Nur Admins dürfen eine
    // andere Person als Tutor:in eintragen.
    if (req.user.role !== 'admin') {
      rest.instructor = req.user.full_name || req.user.email;
      rest.instructor_email = req.user.email;
    }

    const id = newId();
    const now = new Date().toISOString();
    const numRes = await pool.query('SELECT COALESCE(MAX(kurs_nr), 0) + 1 AS next FROM courses');
    const kurs_nr = numRes.rows[0].next;
    const instructorEmail = await resolveInstructorEmail(
      pool, rest.instructor, rest.instructor_email
    );
    const result = await pool.query(`
      INSERT INTO courses
        (id, title, description, short_description, category, instructor, instructor_email,
         date, time, duration_minutes, max_participants, current_participants, location,
         image_url, level, status, extra_dates, kurs_nr, created_by, created_date)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
      RETURNING *
    `, [
      id, title, rest.description || null, rest.short_description || null, category,
      rest.instructor || null, instructorEmail || req.user.email,
      date, rest.time || null, rest.duration_minutes || null,
      maxParticipants, 0, rest.location || null,
      rest.image_url || null, rest.level || 'Alle Studienjahre', rest.status || 'active',
      rest.extra_dates || null, kurs_nr, req.user.email, now
    ]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/entities/courses/:id
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const resultSelect = await pool.query('SELECT * FROM courses WHERE id = $1', [req.params.id]);
    const course = resultSelect.rows[0];
    if (!course) return res.status(404).json({ error: 'not_found' });
    if (!canWriteCourse(req.user, course)) return res.status(403).json({ error: 'forbidden' });

    // current_participants ist bewusst nicht editierbar — der Zähler wird
    // ausschliesslich von den Buchungsrouten innerhalb einer Transaktion geführt.
    const editable = [
      'title','description','short_description','category','instructor','instructor_email',
      'date','time','duration_minutes','max_participants','location',
      'image_url','level','status','extra_dates',
    ];

    // instructor_email wird nie roh aus dem Body übernommen — sonst könnte eine
    // Tutor:in die Kontaktadresse ihres Kurses auf eine beliebige Adresse
    // zeigen lassen. Sie wird ausschliesslich aus der Nutzertabelle aufgelöst,
    // und zwar immer dann, wenn die Tutor:in wechselt.
    const patch = { ...req.body };
    // Kategorie wechseln nur in eine erlaubte. Bestehende Kurse einer
    // entzogenen Kategorie bleiben bearbeit- und absagbar.
    if (patch.category !== undefined && patch.category !== course.category
        && !(await canUseCategory(req.user, patch.category))) {
      return res.status(403).json({ error: 'category_forbidden' });
    }
    if (patch.status !== undefined && !COURSE_STATUSES.includes(patch.status)) {
      return res.status(400).json({ error: 'invalid_status' });
    }
    if (patch.max_participants !== undefined) {
      patch.max_participants = Number(patch.max_participants);
      if (!isValidMax(patch.max_participants)) {
        return res.status(400).json({ error: 'max_participants muss zwischen 1 und 500 liegen' });
      }
      if (patch.max_participants < course.current_participants) {
        return res.status(400).json({ error: 'max_below_participants' });
      }
    }
    if (patch.image_url !== undefined && patch.image_url !== course.image_url && !isSafeImageUrl(patch.image_url)) {
      return res.status(400).json({ error: 'invalid_image_url' });
    }
    // Die Tutor:in eines Kurses wechseln nur Admins
    if (req.user.role !== 'admin') {
      delete patch.instructor;
      delete patch.instructor_email;
    }
    const requestedEmail = patch.instructor_email;
    delete patch.instructor_email;

    if (patch.instructor !== undefined && patch.instructor !== course.instructor) {
      patch.instructor_email = await resolveInstructorEmail(
        pool, patch.instructor, requestedEmail
      );
    }

    const { setClause, values, nextParam } = buildUpdate(patch, editable);
    if (!setClause) return res.json(course);
    values.push(req.params.id);

    // Use RETURNING to avoid second SELECT
    const resultFinal = await pool.query(
      `UPDATE courses SET ${setClause} WHERE id = $${nextParam} RETURNING *`,
      values
    );
    const updated = resultFinal.rows[0];
    // Kurs abgesagt: Mailadressen der Angemeldeten mitliefern, damit sie wie
    // beim Löschen benachrichtigt werden können (vorher erfuhr niemand davon).
    if (updated.status === 'cancelled' && course.status !== 'cancelled') {
      const emails = await pool.query(
        `SELECT DISTINCT user_email FROM bookings WHERE course_id = $1 AND status = 'confirmed'`,
        [req.params.id]
      );
      updated.notify_emails = emails.rows.map((r) => r.user_email).filter(Boolean);
    }
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/entities/courses/:id
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const resultSelect = await pool.query('SELECT * FROM courses WHERE id = $1', [req.params.id]);
    const course = resultSelect.rows[0];
    if (!course) return res.status(404).json({ error: 'not_found' });
    if (!canDeleteCourse(req.user, course)) return res.status(403).json({ error: 'forbidden' });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Admin: Get emails and delete cascading
      if (req.user.role === 'admin') {
        // Get active participants (1 query instead of 2 separate)
        const emailsResult = await client.query(
          `SELECT DISTINCT user_email FROM bookings WHERE course_id = $1 AND status != 'cancelled'`,
          [req.params.id]
        );
        const emails = emailsResult.rows.map(r => r.user_email).filter(e => e);

        // Delete in transaction
        await client.query('DELETE FROM bookings WHERE course_id = $1', [req.params.id]);
        await client.query('DELETE FROM course_feedbacks WHERE course_id = $1', [req.params.id]);
        await client.query('DELETE FROM courses WHERE id = $1', [req.params.id]);

        await client.query('COMMIT');
        res.json({ ok: true, emails, courseTitle: course.title, courseDate: course.date });
      } else {
        // Tutor:innen dürfen nur Kurse ohne aktive Anmeldung löschen. Stornierte
        // Buchungen blockierten das Löschen bisher über den Fremdschlüssel,
        // obwohl der Kurs 0 Teilnehmende zeigte.
        const active = await client.query(
          `SELECT 1 FROM bookings WHERE course_id = $1 AND status <> 'cancelled' LIMIT 1`,
          [req.params.id]
        );
        if (active.rows.length > 0) {
          await client.query('ROLLBACK');
          return res.status(409).json({ error: 'course_has_bookings' });
        }
        await client.query('DELETE FROM bookings WHERE course_id = $1', [req.params.id]);
        await client.query('DELETE FROM course_feedbacks WHERE course_id = $1', [req.params.id]);
        await client.query('DELETE FROM courses WHERE id = $1', [req.params.id]);
        await client.query('COMMIT');
        res.json({ ok: true });
      }
    } catch (err) {
      try { await client.query('ROLLBACK'); } catch {}
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    if (err.code === '23503' && err.constraint === 'bookings_course_id_fkey') {
      return res.status(409).json({ error: 'course_has_bookings' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
