import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { peerskillslab } from "@/api/peerskillslabClient";
import { siteContentKey } from "@/lib/siteContent";
import { setCancellationHours } from "@/lib/courseUtils";

// Gilt nur, bis die Einstellungen geladen sind (gleiche Standards wie server/siteSettings.js)
const LOADING = {
  cancellationHours: 72,
  jobsEmail: "jobs@peerskillslab.ch",
  contactEmail: "info@peerskillslab.ch",
  hourlyWage: 30,
};

// Einstellungen unter Admin → Einstellungen. Der Server prüft die Werte
// (Grenzen, gültige Mailadressen) und liefert sie fertig als «effective».
export function useSettings() {
  const { data } = useQuery({
    queryKey: siteContentKey("settings"),
    queryFn: () => peerskillslab.content.get("settings"),
    staleTime: 5 * 60 * 1000,
  });
  return data?.effective || LOADING;
}

// Einmal in der App eingebunden: gibt die Stornofrist an die Kurs-Hilfsfunktionen weiter
export function SettingsSync() {
  const { cancellationHours } = useSettings();
  useEffect(() => { setCancellationHours(cancellationHours); }, [cancellationHours]);
  return null;
}
