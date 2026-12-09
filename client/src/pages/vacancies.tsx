import { Link } from "react-router";
import { Trash2 } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/app/bits";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { VacancyDialog } from "@/components/app/vacancy-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useAction } from "@/lib/mutations";
import { useApi } from "@/lib/queries";
import { PIPELINE, STAGE_META, VACANCY_STATUS_LABEL } from "@/lib/stages";
import type { VacancyWithStats } from "@/lib/types";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";

const STATUS_TONE = {
  abierta: "bg-emerald-100 text-emerald-800",
  pausada: "bg-amber-100 text-amber-800",
  cerrada: "bg-zinc-100 text-zinc-600",
} as const;

/** Catálogo de vacantes: lo administran el jefe de área (SuperAdmin) y los reclutadores. */
export function VacanciesPage() {
  const q = useApi<VacancyWithStats[]>("/vacancies");

  return (
    <>
      <PageHeader title="Vacantes" description="Avance real de cada vacante: cuántos candidatos hay en cada etapa." actions={<VacancyDialog />} />
      {q.isPending ? (
        <PageSkeleton />
      ) : q.isError ? (
        <LoadError error={q.error} retry={q.refetch} />
      ) : q.data.length === 0 ? (
        <EmptyState>Aún no hay vacantes. Crea la primera.</EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {q.data.map((v) => {
            const active = v.total - v.byStage.descartado;
            return (
              <Card key={v.id}>
                <CardHeader>
                  <CardTitle>{v.title}</CardTitle>
                  <CardDescription>
                    {v.area} · {v.openings} {v.openings === 1 ? "plaza" : "plazas"}
                  </CardDescription>
                  <CardAction className="flex items-center gap-1">
                    <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", STATUS_TONE[v.status])}>{VACANCY_STATUS_LABEL[v.status]}</span>
                    <VacancyDialog vacancy={v} />
                    <DeleteVacancyButton id={v.id} />
                  </CardAction>
                </CardHeader>
                <CardContent className="space-y-4">
                  {v.description && <p className="line-clamp-2 text-sm text-muted-foreground">{v.description}</p>}
                  <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                    {PIPELINE.map((s) =>
                      v.byStage[s] ? <div key={s} className={STAGE_META[s].dot} style={{ flexGrow: v.byStage[s] }} title={STAGE_META[s].short} /> : null,
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center min-[400px]:grid-cols-4">
                    {PIPELINE.map((s) => (
                      <Link key={s} to={`/candidatos?vacante=${v.id}&etapa=${s}`} className="rounded-lg p-1.5 hover:bg-muted">
                        <div className="text-lg font-semibold tabular-nums">{v.byStage[s]}</div>
                        <div className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                          <span className={cn("size-1.5 shrink-0 rounded-full", STAGE_META[s].dot)} />
                          {STAGE_META[s].short}
                        </div>
                      </Link>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {active} activos · {v.byStage.descartado} en historial
                    </span>
                    <Link to={`/candidatos?vacante=${v.id}`} className="text-primary hover:underline">
                      Ver candidatos
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

function DeleteVacancyButton({ id }: { id: number }) {
  const online = useOnline();
  const remove = useAction(() => api.send("DELETE", `/vacancies/${id}`));
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title="Eliminar vacante"
      disabled={remove.isPending || !online}
      onClick={() => {
        if (confirm("¿Eliminar esta vacante?")) remove.mutate();
      }}
    >
      <Trash2 />
    </Button>
  );
}
