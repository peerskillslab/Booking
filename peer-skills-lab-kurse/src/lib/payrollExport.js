import { parseCourseDate, formatCourseDate, courseMonthLabel, courseOutcome } from "@/lib/courseUtils";

// Lohn-Export für Tutor:innen: Stunden × Stundenansatz pro Termin.
// Gezählt werden nur stattgefundene Kurse und nur Termine im Zeitraum, die vorbei sind.
// Zusatztermine (extra_dates) zählen einzeln.

// "10:00 - 12:00" → 2. Ohne lesbare Endzeit null.
export function hoursFromTime(time) {
  const m = /(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/.exec(String(time || ""));
  if (!m) return null;
  const minutes = (+m[3] * 60 + +m[4]) - (+m[1] * 60 + +m[2]);
  return minutes > 0 ? minutes / 60 : null;
}

function sessionsOf(course) {
  let extra = [];
  try {
    extra = course.extra_dates ? JSON.parse(course.extra_dates) : [];
  } catch {
    extra = [];
  }
  return [{ date: course.date, time: course.time }, ...(Array.isArray(extra) ? extra : [])];
}

const round2 = (n) => Math.round(n * 100) / 100;
const chf = (n) => ({ v: round2(n), money: true });

// Ein Eintrag pro bezahltem Termin
export function payrollSessions(courses, from, to, now = new Date()) {
  const out = [];
  courses.forEach((c) => {
    if (c.status === "cancelled" || c.status === "draft") return;
    if (courseOutcome(c, now) !== "Stattgefunden") return;
    sessionsOf(c).forEach((s) => {
      const day = String(s.date || "").slice(0, 10);
      if (!day || day < from || day > to) return;
      const d = parseCourseDate(day);
      if (!d || d >= now) return;
      let hours = hoursFromTime(s.time);
      let note = "";
      if (hours === null) {
        const fallback = Number(c.duration_minutes) || 0;
        hours = fallback / 60;
        note = fallback ? "Dauer aus Kursangabe" : "Zeit fehlt – bitte prüfen";
      }
      out.push({
        key: (c.instructor_email || "").toLowerCase() || c.instructor || "Unbekannt",
        tutor: c.instructor || c.instructor_email || "Unbekannt",
        title: c.title || "—",
        date: day,
        time: s.time || "—",
        hours,
        note,
      });
    });
  });
  return out.sort((a, b) =>
    a.tutor.localeCompare(b.tutor, "de") || a.key.localeCompare(b.key) || `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

// Tabellenzeilen: Details, Summen pro Tutor:in und Monat, Gesamtsumme.
// Gibt auch die Zeilen zurück, die fett sein sollen.
export function payrollRows(sessions, rate) {
  const rows = [["Monat", "Tutor:in", "Kurs", "Datum", "Zeit", "Stunden", "Ansatz CHF", "Betrag CHF", "Hinweis"]];
  sessions.forEach((s) => rows.push([
    courseMonthLabel(s.date), s.tutor, s.title, formatCourseDate(s.date), s.time,
    round2(s.hours), chf(rate), chf(s.hours * rate), s.note,
  ]));

  const sums = new Map();
  sessions.forEach((s) => {
    const k = `${s.key}|${s.date.slice(0, 7)}`;
    if (!sums.has(k)) sums.set(k, { month: courseMonthLabel(s.date), ym: s.date.slice(0, 7), tutor: s.tutor, count: 0, hours: 0 });
    const e = sums.get(k);
    e.count += 1;
    e.hours += s.hours;
  });
  const boldRows = [];
  rows.push([]);
  boldRows.push(rows.length);
  rows.push(["Summe pro Tutor:in und Monat"]);
  boldRows.push(rows.length);
  rows.push(["Monat", "Tutor:in", "Termine", "Stunden", "Betrag CHF"]);
  [...sums.values()]
    .sort((a, b) => a.tutor.localeCompare(b.tutor, "de") || a.ym.localeCompare(b.ym))
    .forEach((e) => rows.push([e.month, e.tutor, e.count, round2(e.hours), chf(e.hours * rate)]));

  const totalHours = sessions.reduce((sum, s) => sum + s.hours, 0);
  rows.push([]);
  boldRows.push(rows.length);
  rows.push(["Total", "", sessions.length, round2(totalHours), chf(totalHours * rate)]);
  return { rows, boldRows };
}
