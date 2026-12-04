import { useState } from "react";
import { CalendarPlus, ClipboardCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toLocalInput } from "@/lib/dates";
import { useAction, useFormAction } from "@/lib/mutations";
import { INTERVIEW_STATUS_LABEL, MODE_LABEL } from "@/lib/stages";
import { INTERVIEW_MODES, INTERVIEW_STATUSES, type CandidateOption, type InterviewStatus } from "@/lib/types";
import { useOnline } from "@/lib/use-online";
import { Field, NativeSelect, SubmitButton } from "./bits";

function defaultSlot() {
  const d = new Date(Date.now() + 86_400_000);
  d.setUTCHours(16, 0, 0, 0); // 10:00 en CDMX
  return toLocalInput(d);
}

export function ScheduleInterviewDialog({
  candidates,
  candidateId,
  interviewerName,
  variant = "default",
}: {
  candidates: CandidateOption[];
  candidateId?: number;
  /** El reclutador en sesión: quien programa la entrevista es quien la hace. */
  interviewerName: string;
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, errors } = useFormAction((data) => api.send("POST", "/interviews", data), () => setOpen(false));

  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <CalendarPlus /> Programar entrevista
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Programar entrevista</DialogTitle>
            <DialogDescription>
              La entrevista queda a tu nombre y el candidato pasa a la etapa «Entrevista». Si aún no tenía reclutador, quedará asignado a ti.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="grid gap-4">
            {candidateId ? (
              <input type="hidden" name="candidateId" value={candidateId} />
            ) : (
              <Field label="Candidato" htmlFor="candidateId" error={errors?.candidateId}>
                <NativeSelect id="candidateId" name="candidateId" required defaultValue="">
                  <option value="" disabled>
                    Selecciona…
                  </option>
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.folio} · {c.name} — {c.vacancy}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <Field label="Fecha y hora" htmlFor="scheduledAt" error={errors?.scheduledAt}>
              <Input id="scheduledAt" name="scheduledAt" type="datetime-local" required defaultValue={defaultSlot()} />
            </Field>
            <div className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
              <span className="text-muted-foreground">Entrevistador: </span>
              <span className="font-medium">{interviewerName} (tú)</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Modalidad" htmlFor="mode">
                <NativeSelect id="mode" name="mode" defaultValue="presencial">
                  {INTERVIEW_MODES.map((m) => (
                    <option key={m} value={m}>
                      {MODE_LABEL[m]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Lugar o enlace" htmlFor="location" error={errors?.location}>
                <Input id="location" name="location" maxLength={200} placeholder="Sala 2 / enlace" />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <SubmitButton pending={pending}>Programar</SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function InterviewResultDialog({ interview }: { interview: { id: number; status: InterviewStatus; result: string | null } }) {
  const [open, setOpen] = useState(false);
  const online = useOnline();
  const { onSubmit, pending } = useFormAction((data) => api.send("PUT", `/interviews/${interview.id}`, data), () => setOpen(false));
  const remove = useAction(() => api.send("DELETE", `/interviews/${interview.id}`), { onSuccess: () => setOpen(false) });

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <ClipboardCheck /> Resultado
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Resultado de la entrevista</DialogTitle>
            <DialogDescription>Registra observaciones y el estado de la entrevista.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="grid gap-4">
            <Field label="Estado" htmlFor="status">
              <NativeSelect id="status" name="status" defaultValue={interview.status}>
                {INTERVIEW_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {INTERVIEW_STATUS_LABEL[s]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Observaciones / evaluación" htmlFor="result">
              <Textarea id="result" name="result" rows={4} maxLength={2000} defaultValue={interview.result ?? ""} />
            </Field>
            <DialogFooter className="sm:justify-between">
              <Button
                type="button"
                variant="destructive"
                disabled={remove.isPending || !online}
                onClick={() => {
                  if (confirm("¿Eliminar esta entrevista?")) remove.mutate();
                }}
              >
                <Trash2 /> Eliminar
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <SubmitButton pending={pending}>Guardar</SubmitButton>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
