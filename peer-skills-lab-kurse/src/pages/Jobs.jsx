import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { peerskillslab } from "@/api/peerskillslabClient";
import { Card, CardContent } from "@/components/ui/card";
import { Briefcase, Loader2, ChevronRight, Clock, Wallet, CalendarDays } from "lucide-react";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { queryKeys } from "@/lib/queryKeys";
import { deadlineText } from "@/lib/jobs";
import { useSettings } from "@/lib/useSettings";
import { useSiteContent } from "@/lib/siteContent";
import { TEXTS_DEFAULTS } from "@/content/defaults";

// Offene Stellen im Peer Skills Lab. Nur mit Login sichtbar.
export default function Jobs() {
  const { user } = useRequireAuth();
  const { jobsEmail: JOBS_EMAIL } = useSettings();
  const texts = useSiteContent("texts", TEXTS_DEFAULTS);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: queryKeys.jobs(),
    queryFn: () => peerskillslab.jobs.list(),
    enabled: !!user,
  });

  return (
    <div className="psl-page">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
          <Briefcase className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Offene Stellen</h1>
          <p className="text-muted-foreground mt-0.5">{texts.jobsIntro}</p>
        </div>
      </div>

      {!user || isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
      ) : jobs.length === 0 ? (
        <Card className="border-border/60">
          <CardContent className="p-8 text-center text-muted-foreground">
            {texts.noJobs} Fragen? Schreib an{" "}
            <a href={`mailto:${JOBS_EMAIL}`} className="text-primary underline">{JOBS_EMAIL}</a>.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Link key={job.id} to={`/JobDetail?id=${encodeURIComponent(job.id)}`} className="block group">
              <Card className="border-border/60 transition-colors group-hover:border-primary/50">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold text-foreground">{job.title}</h2>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2 text-sm text-muted-foreground">
                      {job.pensum && <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" />{job.pensum}</span>}
                      {job.salary && <span className="flex items-center gap-1.5"><Wallet className="w-4 h-4" />{job.salary}</span>}
                      <span className="flex items-center gap-1.5"><CalendarDays className="w-4 h-4" />{deadlineText(job)}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
