// @ts-nocheck
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { peerskillslab } from "@/api/peerskillslabClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import DateInput from "@/components/ui/DateInput";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Briefcase, Plus, Pencil, Trash2, ExternalLink } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useRequireAuth, canManageJobs } from "@/lib/useRequireAuth";
import { queryKeys } from "@/lib/queryKeys";
import { apiErrorMessage } from "@/lib/errorMessages";
import { deadlineText, isExpired } from "@/lib/jobs";
import { useSettings } from "@/lib/useSettings";

const EMPTY = { title: "", pensum: "", salary: "", deadline: "", description: "", status: "published" };

function StatusBadge({ job }) {
  const [text, cls] = job.status === "draft"
    ? ["Entwurf", "bg-muted text-muted-foreground"]
    : isExpired(job)
      ? ["Frist abgelaufen", "bg-amber-500/15 text-amber-700 dark:text-amber-400"]
      : ["Veröffentlicht", "bg-primary/10 text-primary"];
  return <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls}`}>{text}</span>;
}

// Stellenausschreibungen verwalten. Nur Admins mit dem Recht «Jobs».
export default function AdminJobs() {
  const { user } = useRequireAuth(canManageJobs);
  const { jobsEmail: JOBS_EMAIL } = useSettings();
  const allowed = !!user && canManageJobs(user);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(null); // { id|null, form }
  const [pendingDelete, setPendingDelete] = useState(null);

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: queryKeys.adminJobs(),
    queryFn: () => peerskillslab.jobs.list({ all: true }),
    enabled: allowed,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.adminJobs() });
    queryClient.invalidateQueries({ queryKey: queryKeys.jobs() });
    queryClient.invalidateQueries({ queryKey: ["job"] });
  };
  const fail = (title) => (err) => toast({ title, description: apiErrorMessage(err), variant: "destructive", duration: 4000 });

  const save = useMutation({
    mutationFn: ({ id, form }) => id ? peerskillslab.jobs.update(id, form) : peerskillslab.jobs.create(form),
    onSuccess: (_d, { id }) => {
      refresh();
      setEditing(null);
      toast({ title: id ? "Stelle gespeichert" : "Stelle erstellt", duration: 2000 });
    },
    onError: fail("Speichern fehlgeschlagen"),
  });

  const remove = useMutation({
    mutationFn: (id) => peerskillslab.jobs.remove(id),
    onSuccess: () => { refresh(); setPendingDelete(null); toast({ title: "Stelle gelöscht", duration: 2000 }); },
    onError: (err) => { setPendingDelete(null); fail("Löschen fehlgeschlagen")(err); },
  });

  if (!allowed) return (
    <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
  );

  const f = (key, value) => setEditing((e) => ({ ...e, form: { ...e.form, [key]: value } }));
  // DateInput meldet "" auch bei halb getippten Daten. Dann nicht speichern,
  // sonst ginge eine gewollte Frist still verloren.
  const deadlineInvalid = editing && editing.deadlineText !== undefined && editing.deadlineText.trim() !== "" && !editing.form.deadline;

  return (
    <div className="psl-page">
      <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Jobs verwalten</h1>
            <p className="text-muted-foreground mt-0.5">
              Interne Stellen, sichtbar für alle eingeloggten Personen. Bewerbungen gehen an {JOBS_EMAIL}.
            </p>
          </div>
        </div>
        <Button onClick={() => setEditing({ id: null, form: EMPTY })}>
          <Plus className="w-4 h-4 mr-1.5" /> Neue Stelle
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-primary animate-spin" /></div>
      ) : jobs.length === 0 ? (
        <Card className="border-border/60">
          <CardContent className="p-8 text-center text-muted-foreground">Noch keine Stellen erfasst.</CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <Card key={job.id} className="border-border/60">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">{job.title}</span>
                    <StatusBadge job={job} />
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {[job.pensum, job.salary, deadlineText(job)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Link to={`/JobDetail?id=${encodeURIComponent(job.id)}`} title="Ansehen" aria-label="Ansehen">
                    <Button variant="ghost" size="icon" className="h-8 w-8"><ExternalLink className="w-4 h-4" /></Button>
                  </Link>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Bearbeiten" aria-label="Bearbeiten"
                    onClick={() => setEditing({
                      id: job.id,
                      form: {
                        title: job.title || "", pensum: job.pensum || "", salary: job.salary || "",
                        deadline: job.deadline || "", description: job.description || "", status: job.status,
                      },
                    })}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" title="Löschen" aria-label="Löschen"
                    onClick={() => setPendingDelete(job)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? "Stelle bearbeiten" : "Neue Stelle"}</DialogTitle>
            <DialogDescription>Arbeitgeber ist immer das Peer Skills Lab.</DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div>
                <Label>Titel *</Label>
                <Input value={editing.form.title} maxLength={200} onChange={(e) => f("title", e.target.value)}
                  placeholder="z. B. Tutor:in CST Abdomen" className="mt-1.5" />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Pensum / Art</Label>
                  <Input value={editing.form.pensum} maxLength={100} onChange={(e) => f("pensum", e.target.value)}
                    placeholder="z. B. 10–20 %, Stundenlohn" className="mt-1.5" />
                </div>
                <div>
                  <Label>Lohn</Label>
                  <Input value={editing.form.salary} maxLength={100} onChange={(e) => f("salary", e.target.value)}
                    placeholder="z. B. CHF 30.– / Std." className="mt-1.5" />
                </div>
              </div>
              <div>
                <Label>Bewerbungsfrist</Label>
                <div onInput={(e) => setEditing((s) => ({ ...s, deadlineText: e.target.value }))}>
                  <DateInput value={editing.form.deadline} onChange={(v) => f("deadline", v)} className="mt-1.5" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {deadlineInvalid ? "Bitte ein gültiges Datum eingeben (TT.MM.JJJJ) oder das Feld leeren." : "Leer lassen für laufende Bewerbung. Nach der Frist wird die Stelle ausgeblendet."}
                </p>
              </div>
              <div>
                <Label>Beschreibung</Label>
                <Textarea value={editing.form.description} onChange={(e) => f("description", e.target.value)}
                  placeholder="Aufgaben, Anforderungen, Start …" className="mt-1.5 h-48" />
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox checked={editing.form.status === "draft"}
                  onCheckedChange={(v) => f("status", v ? "draft" : "published")} />
                Als Entwurf speichern (noch nicht sichtbar)
              </label>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Abbrechen</Button>
            <Button disabled={!editing?.form.title.trim() || deadlineInvalid || save.isPending}
              onClick={() => save.mutate({ id: editing.id, form: { ...editing.form, deadline: editing.form.deadline || null } })}>
              {save.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Speichern
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Stelle löschen?</AlertDialogTitle>
            <AlertDialogDescription>«{pendingDelete?.title}» wird endgültig gelöscht.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove.mutate(pendingDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
