import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toDateInput } from "@/lib/dates";
import { useFormAction } from "@/lib/mutations";
import type { VacancyOption } from "@/lib/types";
import { Field, NativeSelect, SubmitButton } from "./bits";

type CandidateValues = {
  id: number;
  folio: string;
  name: string;
  email: string;
  phone: string | null;
  vacancyId: number;
  source: string | null;
  notes: string | null;
  appliedAt: string;
};

const SOURCES = ["Bolsa de trabajo", "LinkedIn", "Página web", "Referido", "Redes sociales", "Feria de empleo", "Otro"];

export function CandidateDialog({
  vacancies,
  candidate,
  defaultVacancyId,
}: {
  vacancies: VacancyOption[];
  candidate?: CandidateValues;
  defaultVacancyId?: number;
}) {
  const [open, setOpen] = useState(false);
  const isEdit = Boolean(candidate);
  const { onSubmit, pending, errors } = useFormAction(
    (data) => (candidate ? api.send("PUT", `/candidates/${candidate.id}`, data) : api.send("POST", "/candidates", data)),
    () => setOpen(false),
  );
  const selectable = vacancies.filter((v) => v.status !== "cerrada" || v.id === candidate?.vacancyId);

  return (
    <>
      {isEdit ? (
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Pencil /> Editar
        </Button>
      ) : (
        <Button onClick={() => setOpen(true)}>
          <Plus /> Agregar candidato
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{isEdit ? `Editar ${candidate!.folio}` : "Nuevo candidato"}</DialogTitle>
            <DialogDescription>
              {isEdit ? "Actualiza los datos del aspirante." : "Se asignará un folio único y entrará en la etapa «Recibido»."}
            </DialogDescription>
          </DialogHeader>
          {selectable.length === 0 ? (
            <p className="text-sm text-muted-foreground">Primero crea una vacante abierta.</p>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre completo" htmlFor="name" error={errors?.name} className="sm:col-span-2">
                <Input id="name" name="name" defaultValue={candidate?.name} required minLength={3} maxLength={120} aria-invalid={!!errors?.name} />
              </Field>
              <Field label="Correo" htmlFor="email" error={errors?.email}>
                <Input id="email" name="email" type="email" defaultValue={candidate?.email} required aria-invalid={!!errors?.email} />
              </Field>
              <Field label="Teléfono" htmlFor="phone" error={errors?.phone}>
                <Input id="phone" name="phone" type="tel" maxLength={30} defaultValue={candidate?.phone ?? ""} aria-invalid={!!errors?.phone} />
              </Field>
              <Field label="Vacante" htmlFor="vacancyId" error={errors?.vacancyId}>
                <NativeSelect
                  id="vacancyId"
                  name="vacancyId"
                  required
                  defaultValue={candidate?.vacancyId ?? defaultVacancyId ?? ""}
                  aria-invalid={!!errors?.vacancyId}
                >
                  <option value="" disabled>
                    Selecciona…
                  </option>
                  {selectable.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Fecha de postulación" htmlFor="appliedAt" error={errors?.appliedAt}>
                <Input id="appliedAt" name="appliedAt" type="date" required defaultValue={toDateInput(candidate?.appliedAt ?? new Date())} />
              </Field>
              <Field label="¿Cómo se enteró?" htmlFor="source" className="sm:col-span-2">
                <NativeSelect id="source" name="source" defaultValue={candidate?.source ?? ""}>
                  <option value="">Sin especificar</option>
                  {SOURCES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Observaciones" htmlFor="notes" className="sm:col-span-2">
                <Textarea id="notes" name="notes" rows={3} maxLength={2000} defaultValue={candidate?.notes ?? ""} />
              </Field>
              <DialogFooter className="sm:col-span-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <SubmitButton pending={pending}>{isEdit ? "Guardar cambios" : "Registrar"}</SubmitButton>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
