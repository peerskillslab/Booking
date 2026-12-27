const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://localhost/peerskills';
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

// Erlaubte Werte für courses.level und course_templates.level
const LEVELS = [
  'Alle Studienjahre', 'ab 1. Studienjahr', 'ab 2. Studienjahr', 'ab 3. Studienjahr',
  'ab 4. Studienjahr', 'ab 5. Studienjahr', 'ab 6. Studienjahr',
];
const LEVELS_SQL = LEVELS.map((l) => `'${l}'`).join(',');

// Alte Level-Bezeichnungen aus der Base44-Zeit → heutige Werte
const LEGACY_LEVELS = {
  'Alle Level': 'Alle Studienjahre',
  'Anfänger': 'ab 1. Studienjahr',
  'Fortgeschritten': 'ab 3. Studienjahr',
  'Experte': 'ab 5. Studienjahr',
};

let pool;
let initialized = false;

function getPool() {
  if (!pool) {
    initDb();
  }
  return pool;
}

function initDb() {
  if (initialized) return Promise.resolve(pool);
  initialized = true;

  pool = new Pool({
    connectionString: DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  console.log('Database pool initialized');

  // Initialize schema and test connection — return promise that resolves when complete
  return (async () => {
    try {
      const client = await pool.connect();
      console.log('✓ Database connected');
      client.release();

      const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
      // Kommentarzeilen entfernen statt ganze Anweisungen zu überspringen:
      // Vorher fiel jede Anweisung weg, vor der ein Kommentar stand.
      const statements = schema
        .split(';')
        .map(s => s.split('\n').filter(line => !line.trim().startsWith('--')).join('\n').trim())
        .filter(Boolean);

      for (const statement of statements) {
        await pool.query(statement);
      }
      console.log('✓ Database schema initialized');

      // Level-Werte und CHECK-Constraints nur anfassen, wenn noch Altbestände da
      // sind. Vorher liefen bei jedem Start zehn UPDATEs und die Constraints
      // wurden entfernt und neu angelegt (prüft jedes Mal die ganze Tabelle).
      for (const table of ['courses', 'course_templates']) {
        try {
          const stale = await pool.query(
            `SELECT 1 FROM ${table} WHERE level IS NULL OR level NOT IN (${LEVELS_SQL}) LIMIT 1`
          );
          if (stale.rows.length > 0) {
            for (const [from, to] of Object.entries(LEGACY_LEVELS)) {
              await pool.query(`UPDATE ${table} SET level = $1 WHERE level = $2`, [to, from]);
            }
            await pool.query(
              `UPDATE ${table} SET level = 'Alle Studienjahre' WHERE level IS NULL OR level NOT IN (${LEVELS_SQL})`
            );
            console.log(`✓ ${table}: Level-Werte bereinigt`);
          }

          const def = await pool.query(
            `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = $1`,
            [`${table}_level_check`]
          );
          const current = def.rows[0]?.def || '';
          if (!LEVELS.every((l) => current.includes(l))) {
            await pool.query(`ALTER TABLE ${table} DROP CONSTRAINT IF EXISTS ${table}_level_check`);
            await pool.query(`ALTER TABLE ${table} ADD CONSTRAINT ${table}_level_check CHECK (level IN (${LEVELS_SQL}))`);
            console.log(`✓ ${table}: CHECK constraint aktualisiert`);
          }
        } catch (err) {
          console.log(`⚠ ${table} level migration failed:`, err.message);
        }
      }

      // Nutzer:innen löschen scheiterte mit FK-Verletzung, sobald sie je ein
      // Passwort zurückgesetzt hatten.
      try {
        const fk = await pool.query(
          `SELECT confdeltype FROM pg_constraint WHERE conname = 'password_reset_tokens_user_id_fkey'`
        );
        if (fk.rows[0]?.confdeltype !== 'c') {
          await pool.query(`ALTER TABLE password_reset_tokens
            DROP CONSTRAINT IF EXISTS password_reset_tokens_user_id_fkey`);
          await pool.query(`ALTER TABLE password_reset_tokens
            ADD CONSTRAINT password_reset_tokens_user_id_fkey
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`);
          console.log('✓ password_reset_tokens FK auf ON DELETE CASCADE gesetzt');
        }
      } catch (err) {
        console.log('⚠ password_reset_tokens FK migration failed:', err.message);
      }

      // Doppelbuchungen strukturell ausschliessen. Der Index wird nur angelegt,
      // wenn die Daten sauber sind — bestehende Dubletten werden gemeldet,
      // nicht automatisch gelöscht.
      try {
        const dupes = await pool.query(`
          SELECT course_id, user_email, COUNT(*) AS n
          FROM bookings WHERE status <> 'cancelled'
          GROUP BY course_id, user_email HAVING COUNT(*) > 1
        `);
        if (dupes.rows.length > 0) {
          console.warn(
            `⚠ ${dupes.rows.length} doppelte Buchung(en) gefunden — Unique-Index nicht angelegt.`,
            dupes.rows.map(r => `${r.user_email}@${r.course_id} (${r.n}x)`).join(', ')
          );
        } else {
          await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS uq_bookings_course_user
            ON bookings(course_id, user_email) WHERE status <> 'cancelled'`);
          console.log('✓ Unique-Index auf bookings(course_id, user_email)');
        }
      } catch (err) {
        console.log('⚠ bookings unique index migration failed:', err.message);
      }

      // instructor war bisher nur ein Anzeigename; die Kontaktadresse wurde
      // aus created_by abgeleitet. Nach einem Tutorwechsel liefen beide
      // auseinander — Mails gingen weiter an die ursprünglich anlegende Person.
      try {
        const filled = await pool.query(`
          UPDATE courses c SET instructor_email = u.email
          FROM users u
          WHERE c.instructor_email IS NULL
            AND c.instructor IS NOT NULL
            AND u.full_name = c.instructor
        `);
        // Kurse, deren instructor zu keinem Konto passt: created_by ist die
        // beste verfügbare Näherung.
        const fallback = await pool.query(`
          UPDATE courses SET instructor_email = created_by
          WHERE instructor_email IS NULL AND created_by IS NOT NULL
        `);
        console.log(`✓ instructor_email gesetzt (${filled.rowCount} über Name, ${fallback.rowCount} über created_by)`);
      } catch (err) {
        console.log('⚠ instructor_email backfill failed:', err.message);
      }

      // Zusatzberechtigung «Inhalte bearbeiten»: nicht jede Admin-Person soll die
      // Infoseiten ändern dürfen. Beim ersten Anlegen der Spalte bekommen die
      // bestehenden Admins die Berechtigung einmalig, damit niemand ausgesperrt
      // wird. Danach lässt sie sich in der Nutzerverwaltung entziehen.
      try {
        const col = await pool.query(`
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'can_edit_content'
        `);
        if (col.rows.length === 0) {
          await pool.query('ALTER TABLE users ADD COLUMN can_edit_content BOOLEAN NOT NULL DEFAULT FALSE');
          const granted = await pool.query(`UPDATE users SET can_edit_content = TRUE WHERE role = 'admin'`);
          console.log(`✓ users.can_edit_content angelegt (${granted.rowCount} Admin(s) berechtigt)`);
        }
      } catch (err) {
        console.log('⚠ can_edit_content migration failed:', err.message);
      }

      // Zusatzberechtigung «Jobs»: Stellenausschreibungen verwalten. Beim ersten
      // Anlegen bekommen sie die Admins mit «Inhalte», damit jemand sie weitergeben kann.
      try {
        const col = await pool.query(`
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'can_manage_jobs'
        `);
        if (col.rows.length === 0) {
          await pool.query('ALTER TABLE users ADD COLUMN can_manage_jobs BOOLEAN NOT NULL DEFAULT FALSE');
          const granted = await pool.query(
            `UPDATE users SET can_manage_jobs = TRUE WHERE role = 'admin' AND can_edit_content = TRUE`
          );
          console.log(`✓ users.can_manage_jobs angelegt (${granted.rowCount} Admin(s) berechtigt)`);
        }
      } catch (err) {
        console.log('⚠ can_manage_jobs migration failed:', err.message);
      }

      // E-Mail-Bestätigung: bestehende Konten gelten als bestätigt (DEFAULT TRUE),
      // neue Registrierungen setzen FALSE, bis der Code eingegeben ist.
      try {
        const col = await pool.query(`
          SELECT 1 FROM information_schema.columns
          WHERE table_name = 'users' AND column_name = 'email_verified'
        `);
        if (col.rows.length === 0) {
          await pool.query('ALTER TABLE users ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT TRUE');
          console.log('✓ users.email_verified angelegt (bestehende Konten bestätigt)');
        }
      } catch (err) {
        console.log('⚠ email_verified migration failed:', err.message);
      }

      // Login-Version: Wird beim Passwortwechsel erhöht. Logins (JWT) mit einer
      // älteren Version gelten nicht mehr, so fliegt z. B. wer ein Konto übernommen hatte.
      try {
        await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0');
      } catch (err) {
        console.log('⚠ token_version migration failed:', err.message);
      }

      // Kategorien und Kursrechte: Beim allerersten Start (Tabelle leer) die
      // bisher im Code hinterlegten Kategorien übernehmen und allen bestehenden
      // Tutor:innen alle Kategorien geben, damit niemand ausgesperrt wird.
      // Danach teilen Admins die Rechte in der Nutzer:innenverwaltung zu.
      try {
        const existing = await pool.query('SELECT 1 FROM course_categories LIMIT 1');
        if (existing.rows.length === 0) {
          const client = await pool.connect();
          try {
            await client.query('BEGIN');
            const seed = require('./categorySeed');
            for (const [i, c] of seed.entries()) {
              await client.query(
                `INSERT INTO course_categories (name, short_description, description, level, sort_order)
                 VALUES ($1, $2, $3, $4, $5) ON CONFLICT (name) DO NOTHING`,
                [c.name, c.short_description || null, c.description || null, c.level || null, i]
              );
            }
            // Kategorien, die nur noch in alten Kursen/Vorlagen vorkommen: als
            // inaktiv übernehmen, damit sie im Admin-Bereich sichtbar sind.
            await client.query(`
              INSERT INTO course_categories (name, sort_order, active)
              SELECT DISTINCT category, 1000, FALSE FROM (
                SELECT category FROM courses UNION SELECT category FROM course_templates
              ) c WHERE category IS NOT NULL AND category <> ''
              ON CONFLICT (name) DO NOTHING
            `);
            const granted = await client.query(`
              INSERT INTO tutor_categories (user_id, category)
              SELECT u.id, c.name FROM users u CROSS JOIN course_categories c
              WHERE u.role = 'tutor' AND c.active
              ON CONFLICT DO NOTHING
            `);
            await client.query('COMMIT');
            console.log(`✓ Kategorien übernommen, ${granted.rowCount} Kursrechte an bestehende Tutor:innen vergeben`);
          } catch (err) {
            await client.query('ROLLBACK');
            throw err;
          } finally {
            client.release();
          }
        }
      } catch (err) {
        console.log('⚠ course_categories migration failed:', err.message);
      }

      // Textkorrekturen (du-Form, «:innen»): nur Texte ersetzen, die noch exakt
      // der alten Fassung entsprechen. Selbst geänderte Texte bleiben, ein
      // zweiter Lauf findet nichts mehr. Ausgeschriebene Kurse bleiben unverändert.
      try {
        const fixes = new Map(require('./textFixes'));
        let changed = 0;
        for (const [from, to] of fixes) {
          const cats = await pool.query('UPDATE course_categories SET description = $2 WHERE description = $1', [from, to]);
          const tpls = await pool.query('UPDATE course_templates SET description = $2 WHERE description = $1', [from, to]);
          changed += cats.rowCount + tpls.rowCount;
        }
        const deepFix = (v) => {
          if (typeof v === 'string') return fixes.has(v) ? fixes.get(v) : v;
          if (Array.isArray(v)) return v.map(deepFix);
          if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepFix(x)]));
          return v;
        };
        const pages = await pool.query('SELECT key, value FROM site_content');
        for (const row of pages.rows) {
          const fixed = deepFix(row.value);
          if (JSON.stringify(fixed) !== JSON.stringify(row.value)) {
            await pool.query('UPDATE site_content SET value = $2 WHERE key = $1', [row.key, JSON.stringify(fixed)]);
            changed += 1;
          }
        }
        if (changed > 0) console.log(`✓ Textkorrekturen übernommen (${changed} Einträge)`);
      } catch (err) {
        console.log('⚠ text fix migration failed:', err.message);
      }

      // Monats-Snapshots: einer pro Monat. Öffnen zwei Admins die Statistik
      // gleichzeitig, entstand er bisher doppelt.
      try {
        const dupes = await pool.query(`
          SELECT month_label FROM monthly_stat_snapshots GROUP BY month_label HAVING COUNT(*) > 1
        `);
        if (dupes.rows.length > 0) {
          console.warn('⚠ Doppelte Monats-Snapshots, Unique-Index nicht angelegt:',
            dupes.rows.map(r => r.month_label).join(', '));
        } else {
          await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS uq_snapshots_month
            ON monthly_stat_snapshots(month_label)`);
        }
      } catch (err) {
        console.log('⚠ snapshot unique index migration failed:', err.message);
      }

      console.log('✓ Migrations applied');
    } catch (err) {
      console.error('⚠ Database error:', err.message);
    }
  })();
}

module.exports = { getPool, initDb };
