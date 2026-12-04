import { useState } from "react";
import { NavLink } from "react-router";
import { BarChart3, Briefcase, CalendarDays, FolderOpen, Home, Menu, UserCog, UserRound, X } from "lucide-react";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

const STAFF: Role[] = ["jefe_area", "reclutador"];

export const NAV: { href: string; label: string; icon: typeof Home; roles: Role[] }[] = [
  { href: "/", label: "Inicio", icon: Home, roles: STAFF },
  { href: "/candidatos", label: "Candidatos", icon: UserRound, roles: STAFF },
  { href: "/vacantes", label: "Vacantes", icon: Briefcase, roles: STAFF },
  { href: "/entrevistas", label: "Entrevistas", icon: CalendarDays, roles: STAFF },
  { href: "/perfiles", label: "Perfiles de puesto", icon: FolderOpen, roles: ["jefe_area", "reclutador", "director"] },
  { href: "/reportes", label: "Reportes", icon: BarChart3, roles: ["jefe_area"] },
  { href: "/equipo", label: "Equipo", icon: UserCog, roles: ["jefe_area"] },
];

function NavLinks({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  return (
    <nav className="space-y-1">
      {NAV.filter((item) => item.roles.includes(role)).map(({ href, label, icon: Icon }) => (
        <NavLink
          key={href}
          to={href}
          end={href === "/"}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )
          }
        >
          <Icon className="size-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function Footer() {
  return (
    <div className="rounded-xl bg-sidebar-accent/60 p-4 text-xs leading-relaxed text-sidebar-foreground/80">
      Un mejor proceso de reclutamiento empieza con una buena organización.
    </div>
  );
}

export function Sidebar({ role }: { role: Role }) {
  return (
    <aside className="sticky top-0 hidden h-svh w-60 shrink-0 flex-col gap-8 bg-sidebar p-5 text-sidebar-foreground lg:flex">
      <Logo className="text-white" />
      <NavLinks role={role} />
      <div className="mt-auto">
        <Footer />
      </div>
    </aside>
  );
}

export function MobileNav({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Abrir menú"
        onClick={() => setOpen(true)}
        className="grid size-9 place-items-center rounded-lg border bg-background"
      >
        <Menu className="size-4" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex w-64 max-w-[85%] flex-col gap-8 overflow-y-auto bg-sidebar p-5 text-sidebar-foreground shadow-xl">
            <div className="flex items-center justify-between">
              <Logo className="text-white" />
              <button type="button" aria-label="Cerrar menú" onClick={() => setOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            <NavLinks role={role} onNavigate={() => setOpen(false)} />
            <div className="mt-auto">
              <Footer />
            </div>
          </div>
          <button type="button" aria-label="Cerrar" className="flex-1 bg-black/30" onClick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
