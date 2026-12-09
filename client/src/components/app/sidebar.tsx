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
    
  );
}

function Footer() {
  return (
    
  );
}

export function Sidebar({ role }: { role: Role }) {
  return (
    
  );
}

export function MobileNav({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);
  return (
    
  );
}
