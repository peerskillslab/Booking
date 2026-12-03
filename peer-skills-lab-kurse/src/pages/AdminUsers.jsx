// @ts-nocheck
import React, { useState } from "react";
import { peerskillslab } from "@/api/peerskillslabClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Users, User, Search, Trash2, KeyRound } from "lucide-react";
import { motion } from "framer-motion";
import { queryKeys } from "@/lib/queryKeys";
import { useToast } from "@/components/ui/use-toast";
import { useRequireAuth, isAdminUser } from "@/lib/useRequireAuth";
import { useCategories } from "@/lib/useCategories";
import CategoryRightsDialog from "@/components/admin/CategoryRightsDialog";

const ROLES = [
  { value: "student", label: "Student:in" },
  { value: "tutor", label: "Tutor:in" },
  { value: "admin", label: "Admin" },
];

export default function AdminUsers() {
  const { toast } = useToast();
  const { user } = useRequireAuth(isAdminUser);
  const currentUser = user?.role === "admin" ? user : null;
  const [search, setSearch] = useState("");
  const [pendingRoleChange, setPendingRoleChange] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [rightsFor, setRightsFor] = useState(null);
  const { names: categoryNames } = useCategories();
  const queryClient = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: queryKeys.adminUsers(),
    queryFn: () => peerskillslab.entities.User.list("-created_date"),
    enabled: !!currentUser,
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }) => peerskillslab.entities.User.update(id, { role }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.usersForInstructor() });
      toast({ title: "Rolle aktualisiert", duration: 2000 });
      setPendingRoleChange(null);
    },
    onError: (err) => {
      toast({
        title: "Fehler beim Aktualisieren",
        description: err.data?.error || "Bitte versuche es später erneut.",
        variant: "destructive",
        duration: 3000
      });
    },
  });

  // Zusatzberechtigungen «Inhalte bearbeiten» und «Jobs»: Nur wer sie selbst hat, darf sie vergeben.
  const permissionMutation = useMutation({
    mutationFn: ({ id, field, value }) => peerskillslab.entities.User.update(id, { [field]: value }),
    onSuccess: (_data, { value }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers() });
      toast({ title: value ? "Berechtigung erteilt" : "Berechtigung entzogen", duration: 2000 });
    },
    onError: (err) => {
      toast({
        title: "Fehler beim Ändern der Berechtigung",
        description: err.data?.error === "last_content_editor"
          ? "Mindestens eine Person muss Inhalte bearbeiten dürfen."
          : err.data?.error === "last_job_manager"
            ? "Mindestens eine Person muss Jobs verwalten dürfen."
          : err.status === 403
            ? "Nur Personen mit dieser Berechtigung dürfen sie vergeben."
            : "Bitte versuche es später erneut.",
        variant: "destructive",
        duration: 4000,
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id) => peerskillslab.entities.User.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.adminUsers() });
      queryClient.invalidateQueries({ queryKey: queryKeys.usersForInstructor() });
      toast({ title: "Nutzer:in gelöscht", duration: 2000 });
      setPendingDelete(null);
    },
    onError: (err) => {
      toast({
        title: "Fehler beim Löschen",
        description: err.data?.error === "last_admin"
          ? "Die letzte Admin-Person kann nicht gelöscht werden."
          : "Bitte versuche es später erneut.",
        variant: "destructive",
        duration: 4000
      });
    },
  });

  const filteredUsers = (group, role) => {
    let result = group;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((u) =>
        u.full_name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
      );
    }
    if (role === "student") {
      result = [...result].sort((a, b) => (a.studienjahr || 1) - (b.studienjahr || 1));
    }
    return result;
  };

  if (!currentUser) return (
    <div className="flex justify-center py-20">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
    </div>
  );

  return (
    <div className="psl-page">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Users className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Nutzer:innenverwaltung</h1>
            <p className="text-muted-foreground mt-0.5">{users.length} registrierte Nutzer:innen</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-8" style={{ maxWidth: 320 }}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Nach Name oder E-Mail suchen…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            style={{ height: 40, borderRadius: 11 }}
          />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : (
          <div className="space-y-10">
            {[
              { role: "tutor", label: "Tutor:innen" },
              { role: "admin", label: "Admins" },
              { role: "student", label: "Student:innen" },
            ].map(({ role, label }) => {
              const rawGroup = users.filter((u) => u.role === role);
              const group = filteredUsers(rawGroup, role);
              if (search && group.length === 0) return null;
              return (
                <div key={role}>
                  <h2 className="text-lg font-semibold text-foreground mb-3 pb-2 border-b border-border">
                    {label} <span className="text-sm font-normal text-muted-foreground">({group.length})</span>
                  </h2>
                  {group.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">Keine {label}</p>
                  ) : (
                    <div className="space-y-3">
                      {group.map((u, i) => (
                        <motion.div
                          key={u.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.03 }}
                        >
                          <Card className="border-border/60">
                            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: "oklch(94% 0.03 195)", color: "oklch(41% 0.10 195)" }}>
                                  <User className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="font-semibold text-foreground flex items-center gap-2 flex-wrap">
                                    <span className="truncate">{u.full_name || "—"}</span>
                                    {u.studienjahr && (
                                      <span className="text-xs font-normal text-muted-foreground">{u.studienjahr}. Jahr</span>
                                    )}
                                  </div>
                                  <div className="text-sm text-muted-foreground truncate">{u.email}</div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                {u.role === "tutor" && (() => {
                                  const n = categoryNames.filter((c) => (u.categories || []).includes(c)).length;
                                  return (
                                    <button
                                      onClick={() => setRightsFor({ id: u.id, name: u.full_name || u.email, categories: u.categories || [] })}
                                      title="Welche Kategorien diese Person ausschreiben darf"
                                      className={`h-8 px-2.5 rounded-md border text-xs flex items-center gap-1.5 transition-colors hover:bg-muted/60 ${n === 0 ? "border-destructive/40 text-destructive" : "border-border text-muted-foreground"}`}
                                    >
                                      <KeyRound className="w-3.5 h-3.5" />
                                      Kurse: {n === categoryNames.length && n > 0 ? "alle" : `${n} von ${categoryNames.length}`}
                                    </button>
                                  );
                                })()}
                                {u.role === "admin" && (
                                  <label
                                    className="flex items-center gap-1.5 text-xs text-muted-foreground mr-1"
                                    title={currentUser.can_edit_content
                                      ? "Darf die Texte der Infoseiten bearbeiten"
                                      : "Nur Personen mit dieser Berechtigung dürfen sie vergeben"}
                                  >
                                    <Checkbox
                                      checked={!!u.can_edit_content}
                                      disabled={!currentUser.can_edit_content || u.id === currentUser.id || permissionMutation.isPending}
                                      onCheckedChange={(v) => permissionMutation.mutate({ id: u.id, field: "can_edit_content", value: v === true })}
                                    />
                                    Inhalte bearbeiten
                                  </label>
                                )}
                                {u.role === "admin" && (
                                  <label
                                    className="flex items-center gap-1.5 text-xs text-muted-foreground mr-1"
                                    title={currentUser.can_manage_jobs
                                      ? "Darf Stellenausschreibungen erstellen und bearbeiten"
                                      : "Nur Personen mit dieser Berechtigung dürfen sie vergeben"}
                                  >
                                    <Checkbox
                                      checked={!!u.can_manage_jobs}
                                      disabled={!currentUser.can_manage_jobs || u.id === currentUser.id || permissionMutation.isPending}
                                      onCheckedChange={(v) => permissionMutation.mutate({ id: u.id, field: "can_manage_jobs", value: v === true })}
                                    />
                                    Jobs
                                  </label>
                                )}
                                <Select
                                  value={u.role || "student"}
                                  onValueChange={(newRole) => {
                                    if (newRole === (u.role || "student")) return;
                                    setPendingRoleChange({ id: u.id, name: u.full_name || u.email, newRole });
                                  }}
                                  disabled={u.id === currentUser.id}
                                >
                                  <SelectTrigger className="w-36 text-xs" style={{ height: 32, borderRadius: 8 }}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {ROLES.map((r) => (
                                      <SelectItem key={r.value} value={r.value} className="text-xs">
                                        {r.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <button
                                  onClick={() => setPendingDelete({ id: u.id, name: u.full_name || u.email })}
                                  disabled={u.id === currentUser.id}
                                  title="Nutzer:in löschen"
                                  className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      <CategoryRightsDialog person={rightsFor} onClose={() => setRightsFor(null)} />

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => { if (!open) setPendingDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nutzer:in löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{pendingDelete?.name}</strong> wird unwiderruflich gelöscht. Alle Buchungen dieser Person bleiben in der Datenbank erhalten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteUserMutation.mutate(pendingDelete.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Ja, löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Role change confirmation dialog */}
      <AlertDialog open={!!pendingRoleChange} onOpenChange={(open) => { if (!open) setPendingRoleChange(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rolle ändern?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{pendingRoleChange?.name}</strong> wird zur Rolle{" "}
              <strong>{ROLES.find((r) => r.value === pendingRoleChange?.newRole)?.label}</strong> geändert.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction onClick={() => updateRoleMutation.mutate({ id: pendingRoleChange.id, role: pendingRoleChange.newRole })}>
              Bestätigen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
