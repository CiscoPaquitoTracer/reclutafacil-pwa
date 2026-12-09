import { UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, tagline = true }: { className?: string; tagline?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="grid size-9 place-items-center rounded-xl bg-blue-500 text-white shadow-sm">
        <UsersRound className="size-5" />
      </div>
      <div className="leading-tight">
        <div className="text-lg font-semibold tracking-tight">ReclutaFácil</div>
        {tagline && <div className="text-xs opacity-70">Tu talento, nuestro futuro</div>}
      </div>
    </div>
  );
}
