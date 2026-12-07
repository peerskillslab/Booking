import React from "react";
import LegalPage from "@/components/info/LegalPage";
import { useSiteContent } from "@/lib/siteContent";
import { DATENSCHUTZ_DEFAULTS } from "@/content/defaults";

// Text bearbeitbar unter Admin → Seiten & Texte → Datenschutz
export default function Datenschutz() {
  const content = useSiteContent("datenschutz", DATENSCHUTZ_DEFAULTS);
  return <LegalPage content={content} />;
}
