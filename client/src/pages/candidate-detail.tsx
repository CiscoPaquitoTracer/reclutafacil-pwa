import { Link, useNavigate, useParams } from "react-router";
import { Archive, ArrowLeft, Briefcase, CalendarDays, Check, FolderOpen, Hand, History, Mail, Megaphone, Phone, RotateCcw, Trash2 } from "lucide-react";
import { EmptyState, PersonAvatar, StageBadge } from "@/components/app/bits";
import { CandidateDialog } from "@/components/app/candidate-dialog";
import { InterviewResultDialog, ScheduleInterviewDialog } from "@/components/app/interview-dialogs";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { fmtDate, fmtDateTime, relativeDays } from "@/lib/dates";
import { useAction } from "@/lib/mutations";
import { useApi } from "@/lib/queries";
import { INTERVIEW_STATUS_LABEL, MODE_LABEL, PIPELINE, STAGE_META } from "@/lib/stages";
import type { CandidateDetail, Stage, VacancyOption } from "@/lib/types";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";

const STATUS_TONE = {
  programada: "bg-violet-100 text-violet-800",
  realizada: "bg-emerald-100 text-emerald-800",
  cancelada: "bg-zinc-100 text-zinc-600",
} as const;

export function CandidateDetailPage() {
  const { id } = useParams();
  const user = useUser();
  const online = useOnline();
  const canEdit = user.role === "reclutador";
  const q = useApi<CandidateDetail>(`/candidates/${Number(id) || 0}`);
  const vacancies = useApi<VacancyOption[]>("/options/vacancies", canEdit);
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <LoadError error={q.error} retry={q.refetch} />;
  const c = q.data;
  const canAct = canEdit && online;

  return (
    <>
      <Link to="/candidatos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Candidatos
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <PersonAvatar name={c.name} className="size-14 text-base" />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{c.name}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="font-mono">{c.folio}</span>·<span>{c.vacancy.title}</span>
              <StageBadge stage={c.stage} />
            </div>
          </div>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            {vacancies.data && <CandidateDialog vacancies={vacancies.data} candidate={c} />}
            <DeleteCandidateButton id={c.id} name={c.name} />
          </div>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Etapa del proceso</CardTitle>
        </CardHeader>
        <CardContent>
          <StageStepper id={c.id} stage={c.stage} readOnly={!canAct} />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Datos del aspirante</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-lg border p-3">
              <div className="mb-2 text-xs font-medium text-muted-foreground">Reclutador asignado</div>
              <Assignment candidateId={c.id} assignee={c.assignee} canTake={canAct} currentUserId={user.userId} />
            </div>
            <Info icon={Mail} label="Correo" value={<a href={`mailto:${c.email}`} className="text-primary hover:underline">{c.email}</a>} />
            <Info icon={Phone} label="Teléfono" value={c.phone ?? "—"} />
            <Info icon={Briefcase} label="Vacante" value={`${c.vacancy.title} · ${c.vacancy.area}`} />
            <Info icon={CalendarDays} label="Postulación" value={`${fmtDate(c.appliedAt)} (hace ${relativeDays(c.appliedAt)} días)`} />
            <Info icon={Megaphone} label="Fuente" value={c.source ?? "Sin especificar"} />
            <Info
              icon={FolderOpen}
              label="Perfil del puesto"
              value={
                <Link to="/perfiles" className="text-primary hover:underline">
                  Consultar perfiles de puesto ({c.vacancy.area})
                </Link>
              }
            />
            <div className="rounded-lg bg-muted/60 p-3">
              <div className="mb-1 text-xs font-medium text-muted-foreground">Observaciones</div>
              <p className="whitespace-pre-wrap">{c.notes || "Sin observaciones."}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Entrevistas</CardTitle>
            <CardAction>
              {canEdit && (!c.assignedTo || c.assignedTo === user.userId) && (
                <ScheduleInterviewDialog candidates={[]} candidateId={c.id} interviewerName={user.name} variant="outline" />
              )}
            </CardAction>
          </CardHeader>
          <CardContent>
            {c.interviews.length === 0 ? (
              <EmptyState>Aún no tiene entrevistas.</EmptyState>
            ) : (
              <ul className="space-y-3">
                {c.interviews.map((i) => (
                  <li key={i.id} className="rounded-lg border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{fmtDateTime(i.scheduledAt)}</span>
                      <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", STATUS_TONE[i.status])}>
                        {INTERVIEW_STATUS_LABEL[i.status]}
                      </span>
                      <span className="ml-auto">{canEdit && <InterviewResultDialog interview={i} />}</span>
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {i.interviewer} · {MODE_LABEL[i.mode]}
                      {i.location ? ` · ${i.location}` : ""}
                    </div>
                    {i.result && <p className="mt-2 rounded-md bg-muted/60 p-2 text-sm">{i.result}</p>}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4 text-primary" /> Historial de seguimiento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="relative space-y-4 border-l pl-6">
            {c.stageEvents.map((e) => (
              <li key={e.id} className="relative">
                <span className={cn("absolute top-1.5 -left-[29px] size-2.5 rounded-full ring-4 ring-card", STAGE_META[e.toStage].dot)} />
                <div className="text-sm">
                  {e.fromStage ? (
                    <>
                      De <b>{STAGE_META[e.fromStage].short}</b> a <b>{STAGE_META[e.toStage].short}</b>
                    </>
                  ) : (
                    <>
                      Ingresó como <b>{STAGE_META[e.toStage].short}</b>
                    </>
                  )}
                  {e.note && <span className="text-muted-foreground"> — {e.note}</span>}
                </div>
                <div className="text-xs text-muted-foreground">{fmtDateTime(e.at)}</div>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </>
  );
}

function Info({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="break-words">{value}</div>
      </div>
    </div>
  );
}

function StageStepper({ id, stage, readOnly }: { id: number; stage: Stage; readOnly: boolean }) {
  const move = useAction((v: { to: Stage; msg: string }) => api.send("PATCH", `/candidates/${id}/stage`, { stage: v.to }).then(() => ({ message: v.msg })));
  const currentIdx = PIPELINE.indexOf(stage as (typeof PIPELINE)[number]);
  const go = (to: Stage, msg: string) => move.mutate({ to, msg });

  return (
    <div className="space-y-3">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Etapas del proceso">
        {PIPELINE.map((s, i) => {
          const done = currentIdx > i;
          const current = s === stage;
          return (
            <li key={s}>
              <button
                type="button"
                disabled={move.isPending || current || readOnly}
                onClick={() => go(s, `Movido a «${STAGE_META[s].short}»`)}
                aria-current={current ? "step" : undefined}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  current && "border-primary bg-primary/5 font-semibold",
                  !current && !readOnly && "hover:bg-muted",
                  done && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold",
                    current ? "bg-primary text-primary-foreground" : done ? "bg-emerald-100 text-emerald-700" : "bg-muted",
                  )}
                >
                  {done ? <Check className="size-3.5" /> : i + 1}
                </span>
                {STAGE_META[s].short}
              </button>
            </li>
          );
        })}
      </ol>
      {!readOnly && (
        <div className="flex flex-wrap gap-2">
          {stage === "descartado" ? (
            <Button variant="outline" size="sm" disabled={move.isPending} onClick={() => go("recibido", "Reactivado en «Recibido»")}>
              <RotateCcw /> Reactivar candidato
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled={move.isPending} onClick={() => go("descartado", "Movido al historial")}>
              <Archive /> No seleccionado<span className="hidden sm:inline"> · enviar a historial</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Un reclutador puede "tomar" al candidato si nadie lo atiende; el jefe de área solo lo consulta. */
function Assignment({
  candidateId,
  assignee,
  canTake,
  currentUserId,
}: {
  candidateId: number;
  assignee: { id: number; name: string } | null;
  canTake: boolean;
  currentUserId: number;
}) {
  const take = useAction(() => api.send("POST", `/candidates/${candidateId}/take`));
  const mine = assignee?.id === currentUserId;
  return (
    <div className="space-y-3">
      {assignee ? (
        <div className="flex items-center gap-3">
          <PersonAvatar name={assignee.name} className="size-8" />
          <div className="text-sm">
            <div className="font-medium">{assignee.name}</div>
            <div className="text-xs text-muted-foreground">{mine ? "Tú le das seguimiento" : "Reclutador responsable"}</div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground italic">Nadie ha tomado a este candidato todavía.</p>
      )}
      {canTake && !assignee && (
        <Button size="sm" disabled={take.isPending} onClick={() => take.mutate()}>
          <Hand /> Tomar candidato
        </Button>
      )}
    </div>
  );
}

function DeleteCandidateButton({ id, name }: { id: number; name: string }) {
  const navigate = useNavigate();
  const online = useOnline();
  const remove = useAction(() => api.send("DELETE", `/candidates/${id}`), { onSuccess: () => navigate("/candidatos") });
  return (
    <Button
      variant="destructive"
      disabled={remove.isPending || !online}
      onClick={() => {
        if (confirm(`¿Eliminar definitivamente a ${name}? Se borrarán sus entrevistas e historial.`)) remove.mutate();
      }}
    >
      <Trash2 /> Eliminar
    </Button>
  );
}
