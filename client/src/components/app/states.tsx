import { CloudOff, RotateCcw } from "lucide-react";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-xl bg-muted" />
    </div>
  );
}

/** Error al cargar una página (incluye el caso sin conexión y sin datos guardados). */
export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const offline = error instanceof ApiError && error.status === 0;
  return (
    <div className="mx-auto max-w-md space-y-3 rounded-xl border border-dashed p-8 text-center">
      <CloudOff className="mx-auto size-8 text-muted-foreground" />
      <p className="font-medium">{offline ? "Sin conexión" : "No se pudo cargar la información"}</p>
      <p className="text-sm text-muted-foreground">
        {offline
          ? "Esta sección aún no se había consultado en este dispositivo. Ábrela de nuevo cuando vuelva el internet."
          : error instanceof Error
            ? error.message
            : "Intenta de nuevo."}
      </p>
      <Button variant="outline" onClick={retry}>
        <RotateCcw /> Reintentar
      </Button>
    </div>
  );
}
