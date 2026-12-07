import React from "react";
import LegalPage from "@/components/info/LegalPage";
import { useSiteContent } from "@/lib/siteContent";
import { IMPRESSUM_DEFAULTS } from "@/content/defaults";

// Text bearbeitbar unter Admin → Seiten & Texte → Impressum
export default function Impressum() {
  const content = useSiteContent("impressum", IMPRESSUM_DEFAULTS);
  return <LegalPage content={content} />;
}
