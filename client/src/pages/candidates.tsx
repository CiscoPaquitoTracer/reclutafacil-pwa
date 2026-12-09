import { useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { Search, X } from "lucide-react";
import { EmptyState, NativeSelect, PageHeader, PersonAvatar, StageBadge } from "@/components/app/bits";
import { CandidateDialog } from "@/components/app/candidate-dialog";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useUser } from "@/lib/auth";
import { fmtDate } from "@/lib/dates";
import { useApi } from "@/lib/queries";
import { STAGE_META } from "@/lib/stages";
import { STAGES, type CandidateRow, type VacancyOption } from "@/lib/types";

export function CandidatesPage() {
  const user = useUser();
  const [params, setParams] = useSearchParams();
  const vacancyId = Number(params.get("vacante")) || undefined;
  const qs = params.toString();
  const rows = useApi<CandidateRow[]>(`/candidates${qs ? `?${qs}` : ""}`);
  const vacancies = useApi<VacancyOption[]>("/options/vacancies");

  return (
    <>
      <PageHeader
        title="Candidatos"
        description="Registro por folio único. Busca, filtra y abre cada expediente."
        actions={
          user.role === "reclutador" && vacancies.data ? (
            <CandidateDialog vacancies={vacancies.data} defaultVacancyId={vacancyId} />
          ) : undefined
        }
      />
      <Filters vacancies={vacancies.data ?? []} params={params} setParams={setParams} />
      {rows.isPending ? (
        <PageSkeleton />
      ) : rows.isError ? (
        <LoadError error={rows.error} retry={rows.refetch} />
      ) : (
        <>
          <Card className="py-0">
            <CardContent className="px-0">
              {rows.data.length === 0 ? (
                <div className="p-4">
                  <EmptyState>No hay candidatos que coincidan con los filtros.</EmptyState>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="hidden w-20 pl-4 min-[400px]:table-cell">Folio</TableHead>
                      <TableHead className="pl-4 min-[400px]:pl-2">Candidato</TableHead>
                      <TableHead className="hidden md:table-cell">Vacante</TableHead>
                      <TableHead className="hidden lg:table-cell">Reclutador</TableHead>
                      <TableHead className="pr-4 sm:pr-2">Etapa</TableHead>
                      <TableHead className="hidden pr-4 text-right sm:table-cell">Postulación</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.data.map((c) => (
                      <TableRow key={c.id} className="relative">
                        <TableCell className="hidden pl-4 font-mono text-xs text-muted-foreground min-[400px]:table-cell">{c.folio}</TableCell>
                        <TableCell className="max-w-[13rem] pl-4 whitespace-normal min-[400px]:pl-2 sm:max-w-none">
                          <div className="flex items-center gap-3">
                            <PersonAvatar name={c.name} className="size-8" />
                            <div className="min-w-0">
                              <Link to={`/candidatos/${c.id}`} className="font-medium after:absolute after:inset-0 hover:underline">
                                {c.name}
                              </Link>
                              <div className="truncate text-xs text-muted-foreground">{c.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">{c.vacancy}</TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {c.assignee ?? <span className="text-xs text-muted-foreground italic">Sin asignar</span>}
                        </TableCell>
                        <TableCell className="pr-4 sm:pr-2">
                          <StageBadge stage={c.stage} />
                        </TableCell>
                        <TableCell className="hidden pr-4 text-right tabular-nums sm:table-cell">{fmtDate(c.appliedAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
          <p className="text-xs text-muted-foreground">
            {rows.data.length} {rows.data.length === 1 ? "registro" : "registros"}
          </p>
        </>
      )}
    </>
  );
}

function Filters({
  vacancies,
  params,
  setParams,
}: {
  vacancies: VacancyOption[];
  params: URLSearchParams;
  setParams: ReturnType<typeof useSearchParams>[1];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

  function set(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const hasFilters = params.has("q") || params.has("vacante") || params.has("etapa");

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative sm:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          key={params.get("q") === null ? "vacio" : "con-texto"}
          type="search"
          defaultValue={params.get("q") ?? ""}
          placeholder="Folio, nombre, correo…"
          aria-label="Buscar"
          onChange={(e) => {
            const v = e.target.value;
            clearTimeout(debounce.current);
            debounce.current = setTimeout(() => set("q", v), 250);
          }}
          className="h-9 w-full rounded-lg border bg-background pr-3 pl-9 text-base outline-none md:text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        />
      </div>
      <NativeSelect className="sm:w-56" value={params.get("vacante") ?? ""} onChange={(e) => set("vacante", e.target.value)} aria-label="Vacante">
        <option value="">Todas las vacantes</option>
        {vacancies.map((v) => (
          <option key={v.id} value={v.id}>
            {v.title}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect className="sm:w-48" value={params.get("etapa") ?? ""} onChange={(e) => set("etapa", e.target.value)} aria-label="Etapa">
        <option value="">Todas las etapas</option>
        {STAGES.map((s) => (
          <option key={s} value={s}>
            {STAGE_META[s].short}
          </option>
        ))}
      </NativeSelect>
      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            if (inputRef.current) inputRef.current.value = "";
            setParams(new URLSearchParams(), { replace: true });
          }}
          className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" /> Limpiar
        </button>
      )}
    </div>
  );
}
