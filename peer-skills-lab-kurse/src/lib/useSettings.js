import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { peerskillslab } from "@/api/peerskillslabClient";
import { siteContentKey, mergeContent } from "@/lib/siteContent";
import { setCancellationHours } from "@/lib/courseUtils";

// Gleiche Standards wie server/siteSettings.js. Sie gelten nur, bis die
// Einstellungen geladen sind; danach liefert der Server Standards und Werte.
const FALLBACK = {
  cancellationHours: "72",
  reminderEnabled: "ja",
  reminderHours: "24",
  jobsEmail: "jobs@peerskillslab.ch",
  contactEmail: "info@peerskillslab.ch",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function intInRange(text, min, max, fallback) {
  const n = Number(String(text).trim());
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
}

// Einstellungen unter Admin → Einstellungen, gleich gelesen wie auf dem Server
export function useSettings() {
  const { data } = useQuery({
    queryKey: siteContentKey("settings"),
    queryFn: () => peerskillslab.content.get("settings"),
    staleTime: 5 * 60 * 1000,
  });
  return useMemo(() => {
    const defaults = data?.defaults || FALLBACK;
    const raw = mergeContent(defaults, data?.value);
    // Leere Felder zählen wie auf dem Server als «nicht gesetzt»
    const pick = (k) => (raw[k] && raw[k].trim() ? raw[k].trim() : defaults[k]);
    const email = (k) => (EMAIL_RE.test(pick(k)) ? pick(k) : defaults[k]);
    return {
      cancellationHours: intInRange(pick("cancellationHours"), 0, 336, 72),
      jobsEmail: email("jobsEmail"),
      contactEmail: email("contactEmail"),
    };
  }, [data]);
}

// Einmal in der App eingebunden: gibt die Stornofrist an die Kurs-Hilfsfunktionen weiter
export function SettingsSync() {
  const { cancellationHours } = useSettings();
  useEffect(() => { setCancellationHours(cancellationHours); }, [cancellationHours]);
  return null;
}
