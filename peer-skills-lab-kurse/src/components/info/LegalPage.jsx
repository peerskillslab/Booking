import React from "react";

const h1Style = { fontSize: 26, fontWeight: 800, fontFamily: "'Plus Jakarta Sans', sans-serif", marginBottom: 0 };
const h2Style = { fontSize: 14.5, fontWeight: 700, fontFamily: "'Plus Jakarta Sans', sans-serif" };

// Text eines Abschnitts: Leerzeile trennt Absätze, Zeilen mit «- » werden zur
// Aufzählung. Bewusst kein HTML, damit eingegebene Texte nichts ausführen.
function Body({ text }) {
  const blocks = String(text || "").split(/\n\s*\n/).map((b) => b.replace(/^\n+|\n+$/g, "")).filter(Boolean);
  return blocks.map((block, i) => {
    const lines = block.split("\n");
    if (lines.every((l) => /^\s*-\s+/.test(l))) {
      return (
        <ul key={i} className="list-disc list-inside text-muted-foreground space-y-1">
          {lines.map((l, j) => <li key={j}>{l.replace(/^\s*-\s+/, "")}</li>)}
        </ul>
      );
    }
    return <p key={i} className="text-muted-foreground whitespace-pre-line">{block}</p>;
  });
}

// Impressum und Datenschutz: Inhalt kommt aus «Inhalte» (useSiteContent)
export default function LegalPage({ content }) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8" style={{ fontFamily: "var(--psl-font, -apple-system, sans-serif)" }}>
      <div className="space-y-2">
        <h1 style={h1Style}>{content.title}</h1>
        {content.intro && <p className="text-sm text-muted-foreground">{content.intro}</p>}
      </div>
      {content.sections.map((s, i) => (
        <section key={i} className="space-y-2">
          {s.heading && <h2 style={h2Style}>{s.heading}</h2>}
          <Body text={s.body} />
        </section>
      ))}
      {content.footnote && <p className="text-sm text-muted-foreground pt-4 border-t border-border">{content.footnote}</p>}
    </div>
  );
}
