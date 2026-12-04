import { useRef, useState, type ChangeEvent } from "react";
import { Download, FileText, FolderOpen, FolderPlus, Pencil, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, Field, PageHeader, SubmitButton } from "@/components/app/bits";
import { LoadError, PageSkeleton } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { useUser } from "@/lib/auth";
import { fmtDate } from "@/lib/dates";
import { useAction, useFormAction } from "@/lib/mutations";
import { useApi } from "@/lib/queries";
import type { ProfileFile, ProfileFolder } from "@/lib/types";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";

const MAX_BYTES = 4 * 1024 * 1024;

const DESCRIPTION = {
  jefe_area: "Una carpeta por departamento. Cada director sube ahí los perfiles de los puestos que necesita cubrir.",
  director: "Sube en la carpeta de tu departamento el perfil en PDF de cada puesto que necesitas cubrir.",
  reclutador: "Consulta el perfil de cada puesto para evaluar si un candidato cumple con lo que se busca.",
} as const;

const fmtSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function ProfilesPage() {
  const user = useUser();
  const q = useApi<ProfileFolder[]>("/profiles");
  const isBoss = user.role === "jefe_area";
  const canManage = (departmentId: number) => isBoss || (user.role === "director" && user.departmentId === departmentId);

  return (
    <>
      <PageHeader title="Perfiles de puesto" description={DESCRIPTION[user.role]} actions={isBoss ? <FolderDialog /> : undefined} />
      {user.role === "director" && !user.departmentId && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Tu cuenta aún no tiene departamento asignado. Pide al jefe de área que te asigne uno para poder subir perfiles.
        </p>
      )}
      {q.isPending ? (
        <PageSkeleton />
      ) : q.isError ? (
        <LoadError error={q.error} retry={q.refetch} />
      ) : q.data.length === 0 ? (
        <EmptyState>
          {isBoss ? "Aún no hay carpetas. Crea una por departamento, por ejemplo Contabilidad o Producción." : "Aún no hay carpetas de departamento."}
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {/* El director ve primero la carpeta de su departamento. */}
          {[...q.data]
            .sort((a, b) => Number(canManage(b.id) && !isBoss) - Number(canManage(a.id) && !isBoss))
            .map((d) => {
              const manage = canManage(d.id);
              const own = manage && !isBoss;
              const hidden = user.role === "director" && !own;
              return (
                <Card key={d.id} className={cn(own && "ring-2 ring-primary/40", hidden && "opacity-70")}>
                  <CardHeader>
                    <CardTitle className="flex min-w-0 items-center gap-2">
                      <FolderOpen className="size-4 shrink-0 text-amber-500" />
                      <span className="truncate">{d.name}</span>
                    </CardTitle>
                    <CardDescription>
                      {own ? "Tu departamento · " : ""}
                      {hidden ? "Otro departamento" : `${d.files.length} ${d.files.length === 1 ? "archivo" : "archivos"}`}
                      {d.directors.length > 0 && ` · Director: ${d.directors.join(", ")}`}
                    </CardDescription>
                    {manage && (
                      <CardAction className="flex items-center gap-1">
                        <UploadButton departmentId={d.id} />
                        {isBoss && <FolderDialog folder={{ id: d.id, name: d.name }} />}
                        {isBoss && <DeleteFolderButton id={d.id} name={d.name} />}
                      </CardAction>
                    )}
                  </CardHeader>
                  <CardContent>
                    {hidden ? null : d.files.length === 0 ? (
                      <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                        {manage ? "Carpeta vacía. Sube aquí los perfiles de puesto en PDF." : "Aún no hay perfiles en esta carpeta."}
                      </p>
                    ) : (
                      <FileList files={d.files} canDelete={manage} />
                    )}
                  </CardContent>
                </Card>
              );
            })}
        </div>
      )}
    </>
  );
}

/** Los PDF se piden con el token y se abren como blob (un enlace normal no lleva la sesión). */
async function openFile(f: ProfileFile, download: boolean) {
  // La pestaña se abre antes de la petición para que el navegador no la bloquee.
  const tab = download ? null : window.open("", "_blank");
  try {
    const blob = await api.blob(`/profiles/files/${f.id}`);
    const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
    if (download) {
      const a = document.createElement("a");
      a.href = url;
      a.download = f.fileName;
      a.click();
    } else if (tab) {
      tab.location.href = url;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    toast.error(err instanceof ApiError ? err.message : "No se pudo abrir el archivo.");
  }
}

function FileList({ files, canDelete }: { files: ProfileFile[]; canDelete: boolean }) {
  return (
    <ul className="divide-y rounded-lg border">
      {files.map((f) => (
        <li key={f.id} className="flex items-center gap-3 p-2.5 text-sm">
          <FileText className="size-5 shrink-0 text-red-600" />
          <div className="min-w-0 flex-1">
            <button type="button" onClick={() => openFile(f, false)} className="block w-full truncate text-left font-medium hover:underline" title={f.fileName}>
              {f.fileName}
            </button>
            <div className="text-xs text-muted-foreground">
              {fmtSize(f.size)} · {fmtDate(f.createdAt)}
            </div>
          </div>
          <button
            type="button"
            title="Descargar"
            onClick={() => openFile(f, true)}
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Download className="size-4" />
            <span className="sr-only">Descargar {f.fileName}</span>
          </button>
          {canDelete && <DeleteProfileButton id={f.id} name={f.fileName} />}
        </li>
      ))}
    </ul>
  );
}

/** Abre el selector de archivos del dispositivo y envía en cuanto se eligen. */
function UploadButton({ departmentId }: { departmentId: number }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [key, setKey] = useState(0); // reinicia el input después de cada envío
  const online = useOnline();
  const upload = useAction((form: FormData) => api.send("POST", `/profiles/departments/${departmentId}/files`, form), {
    onSuccess: () => setKey((k) => k + 1),
  });

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    if (files.length === 0) return;
    const notPdf = files.find((f) => !f.name.toLowerCase().endsWith(".pdf") && f.type !== "application/pdf");
    if (notPdf) {
      toast.error(`«${notPdf.name}» no es PDF.`);
      setKey((k) => k + 1);
      return;
    }
    if (files.reduce((n, f) => n + f.size, 0) > MAX_BYTES) {
      toast.error("Máximo 4 MB por envío. Sube los archivos por separado o comprímelos.");
      setKey((k) => k + 1);
      return;
    }
    const form = new FormData();
    for (const f of files) form.append("files", f);
    upload.mutate(form, { onError: () => setKey((k) => k + 1) });
  }

  return (
    <>
      <input key={key} ref={inputRef} type="file" accept="application/pdf,.pdf" multiple hidden onChange={onPick} />
      <Button type="button" size="sm" variant="outline" disabled={upload.isPending || !online} onClick={() => inputRef.current?.click()}>
        <Upload /> {upload.isPending ? "Subiendo…" : "Subir PDF"}
      </Button>
    </>
  );
}

function DeleteProfileButton({ id, name }: { id: number; name: string }) {
  const online = useOnline();
  const remove = useAction(() => api.send("DELETE", `/profiles/files/${id}`));
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title="Eliminar archivo"
      disabled={remove.isPending || !online}
      onClick={() => {
        if (confirm(`¿Eliminar «${name}»?`)) remove.mutate();
      }}
    >
      <Trash2 />
    </Button>
  );
}

/** Crear o renombrar una carpeta de departamento (solo jefe de área). */
function FolderDialog({ folder }: { folder?: { id: number; name: string } }) {
  const [open, setOpen] = useState(false);
  const { onSubmit, pending, errors } = useFormAction(
    (data) => (folder ? api.send("PUT", `/departments/${folder.id}`, data) : api.send("POST", "/departments", data)),
    () => setOpen(false),
  );

  return (
    <>
      {folder ? (
        <Button variant="ghost" size="icon-sm" title="Renombrar carpeta" onClick={() => setOpen(true)}>
          <Pencil />
        </Button>
      ) : (
        <Button onClick={() => setOpen(true)}>
          <FolderPlus /> Nueva carpeta
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{folder ? "Renombrar carpeta" : "Nueva carpeta"}</DialogTitle>
            <DialogDescription>Una carpeta por departamento, por ejemplo Contabilidad o Producción.</DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit} className="grid gap-4">
            <Field label="Departamento" htmlFor="name" error={errors?.name}>
              <Input id="name" name="name" defaultValue={folder?.name} required minLength={2} maxLength={60} placeholder="Ej. Contabilidad" />
            </Field>
            <DialogFooter>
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

function DeleteFolderButton({ id, name }: { id: number; name: string }) {
  const online = useOnline();
  const remove = useAction(() => api.send("DELETE", `/departments/${id}`));
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title="Eliminar carpeta"
      disabled={remove.isPending || !online}
      onClick={() => {
        if (confirm(`¿Eliminar la carpeta «${name}»?`)) remove.mutate();
      }}
    >
      <Trash2 />
    </Button>
  );
}
