import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useFormAction } from "@/lib/mutations";
import { VACANCY_STATUS_LABEL } from "@/lib/stages";
import { VACANCY_STATUSES, type Vacancy } from "@/lib/types";
import { Field, NativeSelect, SubmitButton } from "./bits";

export function VacancyDialog({ vacancy }: { vacancy?: Vacancy }) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, errors } = useFormAction(
    (data) => (vacancy ? api.send("PUT", `/vacancies/${vacancy.id}`, data) : api.send("POST", "/vacancies", data)),
    () => setOpen(false),
  );

  return (
    <>
      {vacancy ? (
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)} title="Editar vacante">
          <Pencil />
        </Button>
      ) : (
        <Button onClick={() => setOpen(true)}>
          <Plus /> Nueva vacante
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{vacancy ? "Editar vacante" : "Nueva vacante"}</DialogTitle>
            <DialogDescription>Los candidatos se asocian a una vacante específica.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Puesto" htmlFor="title" error={errors?.title} className="sm:col-span-2">
              <Input id="title" name="title" defaultValue={vacancy?.title} required minLength={3} maxLength={120} />
            </Field>
            <Field label="Área" htmlFor="area" error={errors?.area}>
              <Input id="area" name="area" defaultValue={vacancy?.area} required minLength={2} maxLength={80} />
            </Field>
            <Field label="Plazas" htmlFor="openings" error={errors?.openings}>
              <Input id="openings" name="openings" type="number" min={1} max={99} defaultValue={vacancy?.openings ?? 1} required />
            </Field>
            <Field label="Estado" htmlFor="status" className="sm:col-span-2">
              <NativeSelect id="status" name="status" defaultValue={vacancy?.status ?? "abierta"}>
                {VACANCY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {VACANCY_STATUS_LABEL[s]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Requisitos / descripción" htmlFor="description" className="sm:col-span-2">
              <Textarea id="description" name="description" rows={3} maxLength={2000} defaultValue={vacancy?.description ?? ""} />
            </Field>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <SubmitButton pending={pending}>Guardar</SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
