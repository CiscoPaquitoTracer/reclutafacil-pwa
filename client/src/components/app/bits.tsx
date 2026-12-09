import type { ReactNode } from "react";
import type { Stage } from "@/lib/types";
import { avatarColor, initials } from "@/lib/format";
import { STAGE_META } from "@/lib/stages";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/use-online";
import { cn } from "@/lib/utils";

export function StageBadge({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium", STAGE_META[stage].badge, className)}>
      {STAGE_META[stage].short}
    </span>
  );
}

export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold", avatarColor(name), className)}
    >
      {initials(name)}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</div>;
}

export function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-base outline-none md:text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  htmlFor,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {error?.[0] && <p className="text-xs text-destructive">{error[0]}</p>}
    </div>
  );
}

/** Botón de guardar: se desactiva sin conexión (en modo offline solo se consulta). */
export function SubmitButton({ pending, children, pendingText = "Guardando…" }: { pending: boolean; children: ReactNode; pendingText?: string }) {
  const online = useOnline();
  return (
    <Button type="submit" disabled={pending || !online} title={online ? undefined : "Sin conexión"}>
      {pending ? pendingText : online ? children : "Sin conexión"}
    </Button>
  );
}
