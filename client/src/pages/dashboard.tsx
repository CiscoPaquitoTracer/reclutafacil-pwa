import { Link } from "react-router";
import { BarChart3, CalendarDays, CheckCircle2, ClipboardList, Users } from "lucide-react";
import { HBarChart } from "@/components/charts/charts";
import { EmptyState, PageHeader, PersonAvatar } from "@/components/app/bits";
import { CandidateDialog } from "@/components/app/candidate-dialog";
import { KanbanBoard } from "@/components/app/kanban-board";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUser } from "@/lib/auth";
import { fmtDate, fmtTime } from "@/lib/dates";
import { useApi } from "@/lib/queries";
import type { Dashboard } from "@/lib/types";
import { cn } from "@/lib/utils";

export function DashboardPage() {
  const user = useUser();
  const isBoss = user.role === "jefe_area";
  const q = useApi<Dashboard>("/dashboard");
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <LoadError error={q.error} retry={q.refetch} />;
  const { counts, pipeline, upcoming, perVacancy, vacancies } = q.data;
  const active = counts.recibido + counts.revision + counts.entrevista + counts.seleccionado;

  const kpis = [
    { label: "Total de candidatos", value: active, icon: Users, tone: "bg-blue-50 border-blue-100", iconTone: "bg-blue-100 text-blue-700" },
    { label: "En revisión", value: counts.revision, icon: ClipboardList, tone: "bg-amber-50 border-amber-100", iconTone: "bg-amber-100 text-amber-700" },
    { label: "Entrevistas", value: counts.entrevista, icon: CalendarDays, tone: "bg-violet-50 border-violet-100", iconTone: "bg-violet-100 text-violet-700" },
    { label: "Seleccionados", value: counts.seleccionado, icon: CheckCircle2, tone: "bg-emerald-50 border-emerald-100", iconTone: "bg-emerald-100 text-emerald-700" },
  ];

  return (
    <>
      <PageHeader
        title="Panel de reclutamiento"
        description="Gestiona y da seguimiento a tus candidatos en cada etapa del proceso."
        actions={isBoss ? undefined : <CandidateDialog vacancies={vacancies} />}
      />

      {isBoss && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map(({ label, value, icon: Icon, tone, iconTone }) => (
            <div key={label} className={cn("flex items-center gap-4 rounded-xl border p-4", tone)}>
              <div className={cn("grid size-11 place-items-center rounded-full", iconTone)}>
                <Icon className="size-5" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground">{label}</div>
                <div className="text-3xl font-semibold tabular-nums">{value}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <KanbanBoard cards={pipeline} readOnly={isBoss} />

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className={isBoss ? "xl:col-span-3" : "xl:col-span-5"}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-4 text-primary" /> Próximas entrevistas
            </CardTitle>
            <CardAction>
              <Link to="/entrevistas" className="text-sm text-primary hover:underline">
                Ver todas
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <EmptyState>No hay entrevistas programadas.</EmptyState>
            ) : (
              <ul className="divide-y">
                {upcoming.map((i) => (
                  <li key={i.id} className="flex items-center gap-3 py-2.5 text-sm">
                    <div className="w-20 shrink-0 whitespace-nowrap tabular-nums sm:w-24">
                      <div className="font-medium">{fmtDate(i.scheduledAt)}</div>
                      <div className="text-xs text-muted-foreground">{fmtTime(i.scheduledAt)}</div>
                    </div>
                    <PersonAvatar name={i.candidate} className="size-8" />
                    <Link to={`/candidatos/${i.candidateId}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
                      {i.candidate}
                    </Link>
                    <div className="hidden truncate text-muted-foreground sm:block sm:w-48">{i.vacancy}</div>
                    <div
                      className={cn(
                        "hidden w-36 truncate text-right text-xs md:block",
                        i.interviewerId === user.userId ? "font-medium text-primary" : "text-muted-foreground",
                      )}
                    >
                      {i.interviewerId === user.userId ? "Tú entrevistas" : i.interviewer}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {isBoss && (
          <Card className="xl:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="size-4 text-primary" /> Candidatos por vacante
              </CardTitle>
              <CardAction>
                <Link to="/reportes" className="text-sm text-primary hover:underline">
                  Ver detalle
                </Link>
              </CardAction>
            </CardHeader>
            <CardContent>
              <HBarChart data={perVacancy.map((v) => ({ label: v.title, value: v.total }))} />
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
