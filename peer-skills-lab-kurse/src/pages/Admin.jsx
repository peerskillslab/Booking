import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import {
  Loader2, Shield, CalendarCog, Users, Tag, BarChart3, Briefcase, FileText, SlidersHorizontal, Mail, ChevronRight,
} from "lucide-react";
import { useRequireAuth, isAdminUser, canEditContent, canManageJobs } from "@/lib/useRequireAuth";

// Übersicht aller Admin-Funktionen. In der Seitenleiste steht dafür nur ein Knopf «Admin».
const SECTIONS = [
  {
    title: "Kurse & Personen",
    items: [
      { to: "/AdminCourses", icon: CalendarCog, title: "Kurse verwalten", text: "Alle Kurse ansehen, bearbeiten, absagen und Teilnehmende einsehen." },
      { to: "/AdminUsers", icon: Users, title: "Nutzer:innen", text: "Rollen, Kursrechte und Zusatzrechte vergeben." },
      { to: "/AdminCategories", icon: Tag, title: "Kategorien", text: "Kursarten anlegen, umbenennen, sortieren und deaktivieren." },
      { to: "/AdminStats", icon: BarChart3, title: "Statistiken", text: "Zahlen pro Monat, Excel-Exporte und Lohn." },
      { to: "/AdminJobs", icon: Briefcase, title: "Jobs verwalten", text: "Interne Stellen ausschreiben.", allowed: canManageJobs },
    ],
  },
  {
    title: "Webseite",
    items: [
      { to: "/AdminContent", icon: FileText, title: "Seiten & Texte", text: "Über uns, Tutor:in werden, FAQ, Impressum, Datenschutz und kleine Texte.", allowed: canEditContent },
      { to: "/AdminContent?page=emails", icon: Mail, title: "Mails", text: "Texte der Reset-Mail, des Bestätigungscodes und der Kurs-Erinnerung.", allowed: canEditContent },
      { to: "/AdminContent?page=settings", icon: SlidersHorizontal, title: "Einstellungen", text: "Stornofrist, Erinnerungen und Kontaktadressen.", allowed: canEditContent },
    ],
  },
];

export default function Admin() {
  const { user } = useRequireAuth(isAdminUser);

  if (user?.role !== "admin") return (
    <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
  );

  const rights = [canEditContent(user) && "Inhalte", canManageJobs(user) && "Jobs"].filter(Boolean);

  return (
    <div className="psl-page">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Admin</h1>
          <p className="text-muted-foreground mt-0.5">
            {rights.length
              ? `Deine Zusatzrechte: ${rights.join(", ")}.`
              : "Du hast keine Zusatzrechte. «Inhalte» und «Jobs» vergibt eine berechtigte Person unter «Nutzer:innen»."}
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {SECTIONS.map((section) => {
          const items = section.items.filter((i) => !i.allowed || i.allowed(user));
          if (!items.length) return null;
          return (
            <section key={section.title}>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">{section.title}</h2>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {items.map(({ to, icon: Icon, title, text }) => (
                  <Link key={to} to={to} className="block group">
                    <Card className="h-full border-border/60 transition-colors group-hover:border-primary/50">
                      <CardContent className="p-4 flex gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Icon className="text-primary" style={{ width: 18, height: 18 }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-foreground flex items-center gap-1">
                            {title}
                            <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5">{text}</p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
