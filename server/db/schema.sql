CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  full_name   TEXT,
  role        TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('admin','tutor','student')),
  studienjahr INTEGER DEFAULT 1 CHECK (studienjahr BETWEEN 1 AND 6),
  created_date TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE IF NOT EXISTS courses (
  id                   TEXT PRIMARY KEY,
  title                TEXT NOT NULL,
  description          TEXT,
  short_description    TEXT,
  category             TEXT NOT NULL,
  instructor           TEXT,
  instructor_email     TEXT,
  date                 TEXT NOT NULL,
  time                 TEXT,
  duration_minutes     INTEGER,
  max_participants     INTEGER NOT NULL,
  current_participants INTEGER NOT NULL DEFAULT 0,
  location             TEXT,
  image_url            TEXT,
  level                TEXT CHECK (level IN ('Alle Studienjahre','ab 1. Studienjahr','ab 2. Studienjahr','ab 3. Studienjahr','ab 4. Studienjahr','ab 5. Studienjahr','ab 6. Studienjahr')),
  status               TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','cancelled','completed','draft')),
  extra_dates          TEXT,
  kurs_nr              INTEGER,
  created_by           TEXT,
  created_date         TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

ALTER TABLE courses ADD COLUMN IF NOT EXISTS kurs_nr INTEGER;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS instructor_email TEXT;

CREATE TABLE IF NOT EXISTS bookings (
  id           TEXT PRIMARY KEY,
  course_id    TEXT NOT NULL,
  course_title TEXT NOT NULL,
  user_email   TEXT NOT NULL,
  user_name    TEXT,
  status       TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','pending')),
  notes        TEXT,
  price_paid   DOUBLE PRECISION DEFAULT 0,
  attended     BOOLEAN DEFAULT FALSE,
  created_by   TEXT,
  created_date TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE IF NOT EXISTS course_templates (
  id                TEXT PRIMARY KEY,
  title             TEXT NOT NULL,
  description       TEXT,
  short_description TEXT,
  category          TEXT NOT NULL,
  duration_minutes  INTEGER,
  max_participants  INTEGER,
  location          TEXT,
  image_url         TEXT,
  level             TEXT CHECK (level IN ('Alle Studienjahre','ab 1. Studienjahr','ab 2. Studienjahr','ab 3. Studienjahr','ab 4. Studienjahr','ab 5. Studienjahr','ab 6. Studienjahr')),
  session_count     INTEGER DEFAULT 1,
  created_by        TEXT,
  created_date      TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE IF NOT EXISTS monthly_stat_snapshots (
  id                 TEXT PRIMARY KEY,
  month_label        TEXT NOT NULL,
  total_courses      INTEGER,
  total_participants INTEGER,
  total_bookings     INTEGER,
  tutor_data         TEXT,
  course_data        TEXT,
  reset_date         TEXT,
  created_date       TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE IF NOT EXISTS course_feedbacks (
  id                TEXT PRIMARY KEY,
  course_id         TEXT NOT NULL,
  course_title      TEXT NOT NULL,
  instructor        TEXT NOT NULL,
  user_email        TEXT NOT NULL,
  q1_good           TEXT,
  q2_improve        TEXT,
  q3_helpful        INTEGER CHECK (q3_helpful BETWEEN 1 AND 5),
  q4_recommend      TEXT CHECK (q4_recommend IN ('Ja','Eher ja','Eher nein','Nein')),
  created_date      TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  FOREIGN KEY (course_id) REFERENCES courses(id)
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token      TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS site_content (
  -- Bearbeitbare Inhalte der öffentlichen Infoseiten, ein JSON-Dokument pro Seite.
  -- Fehlt ein Eintrag, zeigt das Frontend die Standardtexte aus dem Code.
  key           TEXT PRIMARY KEY,
  value         JSONB NOT NULL,
  updated_by    TEXT,
  updated_date  TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE IF NOT EXISTS images (
  -- Im Admin-Bereich hochgeladene Bilder (Teamfotos, Partner-Logos).
  -- Abgelegt in der Datenbank, weil Dateien im Container einen Deploy nicht überleben.
  -- Ein Bild wird nie verändert: neuer Upload = neue ID.
  id            SERIAL PRIMARY KEY,
  data          BYTEA NOT NULL,
  mime          TEXT NOT NULL,
  created_by    TEXT,
  created_date  TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE IF NOT EXISTS course_categories (
  -- Kursarten (z. B. «CST Abdomen»). Der Name ist der Schlüssel, weil Kurse und
  -- Vorlagen ihn als Text speichern. Umbenennen zieht beides in einer Transaktion nach.
  name              TEXT PRIMARY KEY,
  short_description TEXT,
  description       TEXT,
  level             TEXT,
  sort_order        INTEGER NOT NULL DEFAULT 0,
  -- deaktiviert = nicht mehr wählbar, bestehende Kurse bleiben unverändert
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_date      TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
);

CREATE TABLE IF NOT EXISTS tutor_categories (
  -- Welche Kategorien eine Tutor:in ausschreiben darf. Admins brauchen keine Einträge.
  user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category  TEXT NOT NULL REFERENCES course_categories(name) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (user_id, category)
);

-- Indexes for common filter/sort operations
CREATE INDEX IF NOT EXISTS idx_courses_status       ON courses(status);
CREATE INDEX IF NOT EXISTS idx_courses_date         ON courses(date);
CREATE INDEX IF NOT EXISTS idx_courses_created_by   ON courses(created_by);
CREATE INDEX IF NOT EXISTS idx_bookings_user_email  ON bookings(user_email);
CREATE INDEX IF NOT EXISTS idx_bookings_course_id   ON bookings(course_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status      ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_feedbacks_course_id  ON course_feedbacks(course_id);
CREATE INDEX IF NOT EXISTS idx_feedbacks_instructor ON course_feedbacks(instructor);

CREATE TABLE IF NOT EXISTS email_reminders (
  -- Verschickte Kurs-Erinnerungen, eine Zeile pro Buchung und Termin, verhindert doppelte Mails
  booking_id   TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  session_date TEXT NOT NULL,
  sent_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (booking_id, session_date)
);

CREATE TABLE IF NOT EXISTS jobs (
  -- Interne Stellenausschreibungen des Peer Skills Lab, nur für eingeloggte Personen sichtbar
  id           TEXT PRIMARY KEY,
  title        TEXT NOT NULL,
  description  TEXT,
  pensum       TEXT,
  salary       TEXT,
  deadline     TEXT,
  status       TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published','draft')),
  created_by   TEXT,
  created_date TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  updated_date TEXT
);

CREATE TABLE IF NOT EXISTS email_verifications (
  -- Offener Bestätigungscode pro Konto (nur als Hash), siehe emailVerification.js
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  code_hash  TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0,
  sent_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
