import { useState } from "react";
import { Pencil, Trash2, UserPlus } from "lucide-react";
import { EmptyState, Field, NativeSelect, PageHeader, PersonAvatar, SubmitButton } from "@/components/app/bits";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { useAction, useFormAction } from "@/lib/mutations";
import { useApi } from "@/lib/queries";
import type { Department, Team } from "@/lib/types";
import { useOnline } from "@/lib/use-online";

type MemberRole = "reclutador" | "director";
type Member = { id: number; name: string; email: string; departmentId?: number | null };

const COPY = {
  reclutador: {
    add: "Nuevo reclutador",
    edit: "Editar reclutador",
    help: "Con este correo y contraseña podrá entrar a tomar candidatos y programar entrevistas.",
  },
  director: {
    add: "Nuevo director",
    edit: "Editar director",
    help: "Podrá entrar a Perfiles de puesto y subir los PDF de su departamento.",
  },
} as const;

function Person({ name, email }: { name: string; email: string }) {
  return (
    <div className="flex max-w-[12rem] items-center gap-3 sm:max-w-none">
      <PersonAvatar name={name} className="size-8" />
      <div className="min-w-0">
        <div className="truncate font-medium">{name}</div>
        <div className="truncate text-xs text-muted-foreground">{email}</div>
      </div>
    </div>
  );
}

/** Catálogo de cuentas del equipo: exclusivo del jefe de área (SuperAdmin). */
export function TeamPage() {
  const q = useApi<Team>("/team");
  if (q.isPending) return <PageSkeleton />;
  if (q.isError) return <LoadError error={q.error} retry={q.refetch} />;
  const { recruiters, directors, departments } = q.data;

  return (
    <>
      <PageHeader title="Equipo" description="Cuentas de los reclutadores y de los directores de cada departamento." />

      <Card className="pb-0">
        <CardHeader>
          <CardTitle>Reclutadores</CardTitle>
          <CardDescription>Toman candidatos y realizan las entrevistas.</CardDescription>
          <CardAction>
            <MemberDialog role="reclutador" />
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          {recruiters.length === 0 ? (
            <div className="p-4">
              <EmptyState>Aún no hay reclutadores.</EmptyState>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Reclutador</TableHead>
                  <TableHead className="text-right">Candidatos activos</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Entrevistas próximas</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Seleccionados</TableHead>
                  <TableHead className="w-24 pr-4 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recruiters.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="pl-4">
                      <Person name={u.name} email={u.email} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{u.active}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{u.scheduled}</TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{u.selected}</TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end gap-1">
                        <MemberDialog role="reclutador" member={u} />
                        <DeleteMemberButton id={u.id} name={u.name} role="reclutador" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="pb-0">
        <CardHeader>
          <CardTitle>Directores de departamento</CardTitle>
          <CardDescription>Suben los perfiles de puesto en la carpeta de su departamento.</CardDescription>
          <CardAction>
            <MemberDialog role="director" departments={departments} />
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          {directors.length === 0 ? (
            <div className="p-4">
              <EmptyState>
                {departments.length === 0
                  ? "Primero crea las carpetas de departamento en Perfiles de puesto; luego agrega a sus directores."
                  : "Aún no hay directores. Agrega uno por departamento."}
              </EmptyState>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Director</TableHead>
                  <TableHead>Departamento</TableHead>
                  <TableHead className="w-24 pr-4 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {directors.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="pl-4">
                      <Person name={u.name} email={u.email} />
                    </TableCell>
                    <TableCell>{u.department ?? <span className="text-xs text-muted-foreground italic">Sin departamento</span>}</TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end gap-1">
                        <MemberDialog role="director" member={u} departments={departments} />
                        <DeleteMemberButton id={u.id} name={u.name} role="director" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function MemberDialog({ role, member, departments = [] }: { role: MemberRole; member?: Member; departments?: Department[] }) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, errors } = useFormAction(
    (data) => (member ? api.send("PUT", `/team/${member.id}`, { ...data, role }) : api.send("POST", "/team", { ...data, role })),
    () => setOpen(false),
  );
  const isEdit = Boolean(member);
  const copy = COPY[role];
  const noDepartments = role === "director" && departments.length === 0;

  return (
    <>
      {isEdit ? (
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)} title={copy.edit}>
          <Pencil />
        </Button>
      ) : (
        <Button variant={role === "director" ? "outline" : "default"} onClick={() => setOpen(true)}>
          <UserPlus /> {copy.add}
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{isEdit ? copy.edit : copy.add}</DialogTitle>
            <DialogDescription>{isEdit ? "Deja la contraseña vacía para conservar la actual." : copy.help}</DialogDescription>
          </DialogHeader>
          {noDepartments ? (
            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              Primero crea la carpeta del departamento en <b>Perfiles de puesto</b>; después podrás asignarle un director.
            </p>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-4">
              <Field label="Nombre completo" htmlFor="name" error={errors?.name}>
                <Input id="name" name="name" defaultValue={member?.name} required minLength={3} maxLength={120} />
              </Field>
              <Field label="Correo" htmlFor="email" error={errors?.email}>
                <Input id="email" name="email" type="email" defaultValue={member?.email} required autoComplete="off" />
              </Field>
              {role === "director" && (
                <Field label="Departamento" htmlFor="departmentId" error={errors?.departmentId}>
                  <NativeSelect id="departmentId" name="departmentId" required defaultValue={member?.departmentId ? String(member.departmentId) : ""}>
                    <option value="" disabled>
                      Selecciona…
                    </option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              )}
              <Field label={isEdit ? "Nueva contraseña (opcional)" : "Contraseña"} htmlFor="password" error={errors?.password}>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  minLength={8}
                  maxLength={100}
                  required={!isEdit}
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                />
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <SubmitButton pending={pending}>Guardar</SubmitButton>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function DeleteMemberButton({ id, name, role }: { id: number; name: string; role: MemberRole }) {
  const online = useOnline();
  const remove = useAction(() => api.send("DELETE", `/team/${id}`));
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title={role === "reclutador" ? "Eliminar reclutador" : "Eliminar director"}
      disabled={remove.isPending || !online}
      onClick={() => {
        const extra = role === "reclutador" ? " Sus candidatos quedarán sin asignar." : "";
        if (confirm(`¿Eliminar la cuenta de ${name}?${extra}`)) remove.mutate();
      }}
    >
      <Trash2 />
    </Button>
  );
}
