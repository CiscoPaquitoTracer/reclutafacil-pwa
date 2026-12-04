import { Link } from "react-router";
import { EmptyState, PageHeader, PersonAvatar } from "@/components/app/bits";
import { InterviewResultDialog, ScheduleInterviewDialog } from "@/components/app/interview-dialogs";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUser } from "@/lib/auth";
import { fmtDate, fmtLong, fmtTime, toDateInput } from "@/lib/dates";
import { useApi } from "@/lib/queries";
import { INTERVIEW_STATUS_LABEL, MODE_LABEL } from "@/lib/stages";
import type { CandidateOption, InterviewRow } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATUS_TONE = {
  programada: "bg-violet-100 text-violet-800",
  realizada: "bg-emerald-100 text-emerald-800",
  cancelada: "bg-zinc-100 text-zinc-600",
} as const;

export function InterviewsPage() {
  const user = useUser();
  const canEdit = user.role === "reclutador";
  const q = useApi<{ upcoming: InterviewRow[]; past: InterviewRow[]; candidates: CandidateOption[] }>("/interviews");
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <LoadError error={q.error} retry={q.refetch} />;
  const { upcoming, past, candidates } = q.data;

  // Agrupar próximas por día (en la zona horaria del negocio)
  const byDay = new Map<string, InterviewRow[]>();
  for (const i of upcoming) {
    const key = toDateInput(i.scheduledAt);
    byDay.set(key, [...(byDay.get(key) ?? []), i]);
  }

  return (
    <>
      <PageHeader
        title="Entrevistas"
        description="Agenda de entrevistas con fecha, hora y reclutador responsable."
        actions={canEdit ? <ScheduleInterviewDialog candidates={candidates} interviewerName={user.name} /> : undefined}
      />

      <Card>
        <CardHeader>
          <CardTitle>Próximas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {byDay.size === 0 && <EmptyState>No hay entrevistas pendientes.</EmptyState>}
          {[...byDay.entries()].map(([day, items]) => (
            <section key={day}>
              <h3 className="mb-2 text-sm font-semibold capitalize">{fmtLong(items[0].scheduledAt)}</h3>
              <ul className="divide-y rounded-lg border">
                {items.map((i) => (
                  <Row key={i.id} i={i} showDate={false} canEdit={canEdit} />
                ))}
              </ul>
            </section>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Realizadas, canceladas y pasadas</CardTitle>
        </CardHeader>
        <CardContent>
          {past.length === 0 ? (
            <EmptyState>Sin registros todavía.</EmptyState>
          ) : (
            <ul className="divide-y rounded-lg border">
              {past.map((i) => (
                <Row key={i.id} i={i} showDate canEdit={canEdit} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function Row({ i, showDate, canEdit }: { i: InterviewRow; showDate: boolean; canEdit: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-3 p-3 text-sm">
      <div className="w-[4.75rem] shrink-0 whitespace-nowrap tabular-nums sm:w-20">
        {showDate && <div className="text-xs text-muted-foreground">{fmtDate(i.scheduledAt)}</div>}
        <div className="font-medium">{fmtTime(i.scheduledAt)}</div>
      </div>
      <PersonAvatar name={i.candidate} className="size-8" />
      <div className="min-w-0 flex-1">
        <Link to={`/candidatos/${i.candidateId}`} className="font-medium hover:underline">
          {i.candidate}
        </Link>
        <div className="truncate text-xs text-muted-foreground">
          {i.folio} · {i.vacancy} · {MODE_LABEL[i.mode]}
          {i.location ? ` · ${i.location}` : ""}
        </div>
        {i.result && <div className="mt-1 line-clamp-1 text-xs">{i.result}</div>}
      </div>
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 pl-[calc(4.75rem+0.75rem)] sm:w-auto sm:pl-0">
        <div className="flex items-center gap-2 text-xs">
          <PersonAvatar name={i.interviewer} className="size-6 text-[10px]" />
          <span>
            <span className="hidden text-muted-foreground sm:inline">Entrevista: </span>
            <span className="font-medium">{i.interviewer}</span>
          </span>
        </div>
        <div className="flex flex-1 items-center justify-between gap-2 sm:flex-none">
          <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", STATUS_TONE[i.status])}>{INTERVIEW_STATUS_LABEL[i.status]}</span>
          {canEdit && <InterviewResultDialog interview={i} />}
        </div>
      </div>
    </li>
  );
}
