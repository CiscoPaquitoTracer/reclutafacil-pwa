import { PageHeader, PersonAvatar } from "@/components/app/bits";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { ColumnChart, HBarChart } from "@/components/charts/charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApi } from "@/lib/queries";
import { PIPELINE, STAGE_META } from "@/lib/stages";
import type { Reports } from "@/lib/types";

const pct = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "—");

/** Estadísticas: exclusivas del jefe de área. */
export function ReportsPage() {
  const q = useApi<Reports>("/reports");
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <LoadError error={q.error} retry={q.refetch} />;
  const { counts, vacancies, recruiters, unassigned, ...r } = q.data;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const reachedInterview = counts.entrevista + counts.seleccionado;
  const done = r.interviewStatus.find((s) => s.status === "realizada")?.n ?? 0;
  const scheduled = r.interviewStatus.find((s) => s.status === "programada")?.n ?? 0;

  const tiles = [
    { label: "Tasa de selección", value: pct(counts.seleccionado, total), hint: `${counts.seleccionado} de ${total} postulantes` },
    { label: "Llegan a entrevista", value: pct(reachedInterview, total), hint: `${reachedInterview} candidatos` },
    {
      label: "Días promedio para seleccionar",
      value: r.avgDaysToHire === null ? "—" : r.avgDaysToHire.toFixed(1),
      hint: "Desde la postulación",
    },
    { label: "Entrevistas", value: String(done + scheduled), hint: `${done} realizadas · ${scheduled} programadas` },
  ];

  const weekFmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });

  return (
    <>
      <PageHeader title="Reportes" description="Indicadores básicos para supervisar el proceso de selección." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map((t) => (
          <Card key={t.label} size="sm">
            <CardContent className="space-y-1">
              <div className="text-sm text-muted-foreground">{t.label}</div>
              <div className="text-3xl font-semibold tabular-nums">{t.value}</div>
              <div className="text-xs text-muted-foreground">{t.hint}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Candidatos por etapa</CardTitle>
            <CardDescription>Incluye el historial de no seleccionados.</CardDescription>
          </CardHeader>
          <CardContent>
            <HBarChart data={[...PIPELINE, "descartado" as const].map((s) => ({ label: STAGE_META[s].short, value: counts[s] }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Postulaciones por semana</CardTitle>
            <CardDescription>Semana que inicia el lunes indicado.</CardDescription>
          </CardHeader>
          <CardContent>
            <ColumnChart data={r.weekly.map((w) => ({ label: weekFmt.format(new Date(`${w.week}T00:00:00Z`)), value: w.n }))} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Fuente de reclutamiento</CardTitle>
            <CardDescription>¿Por dónde llegan los candidatos?</CardDescription>
          </CardHeader>
          <CardContent>
            <HBarChart data={r.bySource.map((s) => ({ label: s.source, value: s.n }))} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Carga por reclutador</CardTitle>
            <CardDescription>
              Candidatos que cada reclutador tomó y sus entrevistas.{" "}
              {unassigned > 0 && (
                <span className="font-medium text-amber-700">{unassigned} candidatos activos aún sin reclutador.</span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Reclutador</TableHead>
                  <TableHead className="text-right">
                    <span className="sm:hidden">Activos</span>
                    <span className="hidden sm:inline">Candidatos activos</span>
                  </TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Entrevistas próximas</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Entrevistas realizadas</TableHead>
                  <TableHead className="pr-4 text-right">Seleccionados</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recruiters.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="pl-4">
                      <div className="flex max-w-[12rem] items-center gap-3 sm:max-w-none">
                        <PersonAvatar name={u.name} className="size-8" />
                        <div className="min-w-0">
                          <div className="truncate font-medium">{u.name}</div>
                          <div className="truncate text-xs text-muted-foreground">{u.email}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{u.active}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{u.scheduled}</TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{u.done}</TableCell>
                    <TableCell className="pr-4 text-right tabular-nums">{u.selected}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Avance por vacante</CardTitle>
            <CardDescription>Candidatos en cada etapa.</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Vacante</TableHead>
                  {PIPELINE.map((s) => (
                    <TableHead key={s} className="text-right">
                      {STAGE_META[s].short}
                    </TableHead>
                  ))}
                  <TableHead className="pr-4 text-right">Plazas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vacancies.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="max-w-[10rem] truncate pl-4 font-medium sm:max-w-none">{v.title}</TableCell>
                    {PIPELINE.map((s) => (
                      <TableCell key={s} className="text-right tabular-nums">
                        {v.byStage[s] || <span className="text-muted-foreground">0</span>}
                      </TableCell>
                    ))}
                    <TableCell className="pr-4 text-right tabular-nums">
                      {v.byStage.seleccionado}/{v.openings}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
