import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { peerskillslab } from "@/api/peerskillslabClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Loader2, Mail, Clock, Wallet, CalendarDays, Building2 } from "lucide-react";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { queryKeys } from "@/lib/queryKeys";
import { applyHref, deadlineText, isExpired } from "@/lib/jobs";
import { useSettings } from "@/lib/useSettings";

export default function JobDetail() {
  const { user } = useRequireAuth();
  const { jobsEmail: JOBS_EMAIL } = useSettings();
  const id = new URLSearchParams(window.location.search).get("id");

  const { data: job, isLoading, isError } = useQuery({
    queryKey: queryKeys.job(id),
    queryFn: () => peerskillslab.jobs.get(id),
    enabled: !!user && !!id,
    retry: false,
  });

  const back = (
    <Link to="/Jobs">
      <Button variant="outline" size="sm"><ArrowLeft className="w-4 h-4 mr-2" /> Alle Stellen</Button>
    </Link>
  );

  if (!user || (isLoading && id)) {
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>;
  }

  if (!id || isError || !job) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <h2 className="text-xl font-semibold">Stelle nicht gefunden</h2>
        <p className="text-muted-foreground text-sm">Vielleicht ist sie schon besetzt oder die Frist ist abgelaufen.</p>
        {back}
      </div>
    );
  }

  const facts = [
    { icon: Building2, label: "Arbeitgeber", value: "Peer Skills Lab" },
    job.pensum && { icon: Clock, label: "Pensum / Art", value: job.pensum },
    job.salary && { icon: Wallet, label: "Lohn", value: job.salary },
    { icon: CalendarDays, label: "Frist", value: deadlineText(job).replace(/^Bewerbung bis /, "") },
  ].filter(Boolean);

  return (
    <div className="max-w-[900px] mx-auto px-4 md:px-6 pt-6 pb-20">
      <div className="mb-5">{back}</div>
      <div className="grid md:grid-cols-[1.6fr_1fr] gap-8">
        <div>
          {job.status === "draft" && <p className="text-sm text-amber-600 mb-2">Entwurf, nur für dich sichtbar</p>}
          {job.status !== "draft" && isExpired(job) && <p className="text-sm text-amber-600 mb-2">Frist abgelaufen, nur für dich sichtbar</p>}
          <h1 className="text-3xl font-bold text-foreground">{job.title}</h1>
          {job.description && (
            <p className="mt-5 text-foreground/90 leading-relaxed whitespace-pre-line">{job.description}</p>
          )}
        </div>
        <Card className="border-border/60 h-fit">
          <CardContent className="p-5 space-y-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex gap-3">
                <Icon className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                <div>
                  <div className="text-xs text-muted-foreground">{label}</div>
                  <div className="text-sm font-medium">{value}</div>
                </div>
              </div>
            ))}
            <a href={applyHref(job, JOBS_EMAIL)} className="block">
              <Button className="w-full"><Mail className="w-4 h-4 mr-2" /> Bewerben</Button>
            </a>
            <p className="text-xs text-muted-foreground text-center">
              Bewerbung per Mail an <a href={applyHref(job, JOBS_EMAIL)} className="underline">{JOBS_EMAIL}</a>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
