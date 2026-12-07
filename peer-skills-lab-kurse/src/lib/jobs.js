import { formatCourseDate } from "@/lib/courseUtils";


// Heute in der Schweiz als "YYYY-MM-DD" (gleiche Regel wie der Server)
export function todayZurich() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
}

export const isExpired = (job) => !!job.deadline && job.deadline < todayZurich();

export const deadlineText = (job) => job.deadline ? `Bewerbung bis ${formatCourseDate(job.deadline)}` : "Laufende Bewerbung";

// email: Bewerbungs-Adresse aus Admin → Einstellungen (useSettings().jobsEmail)
export function applyHref(job, email) {
  return `mailto:${email}?subject=${encodeURIComponent(`Bewerbung: ${job.title}`)}`;
}
