import { Suspense, type FormEvent } from "react";
import { Navigate, Outlet, useNavigate } from "react-router";
import { LogOut, Search } from "lucide-react";
import { ROLE_LABEL, useAuth } from "@/lib/auth";
import { initials } from "@/lib/format";
import type { Role } from "@/lib/types";
import { ConnectionPill, OfflineBanner } from "./offline-banner";
import { MobileNav, Sidebar } from "./sidebar";
import { PageSkeleton } from "./states";

function CandidateSearch() {
  const navigate = useNavigate();
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    navigate(q ? `/candidatos?q=${encodeURIComponent(q)}` : "/candidatos");
  }
  return (
    <form onSubmit={onSubmit} className="relative min-w-0 max-w-md flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        name="q"
        type="search"
        placeholder="Buscar candidatos…"
        aria-label="Buscar candidatos por folio, nombre o vacante"
        className="h-9 w-full rounded-lg border bg-muted/40 pr-3 pl-9 text-base outline-none md:text-sm focus-visible:border-ring focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-ring/40"
      />
    </form>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  if (!user) return null;
  return (
    <div className="flex items-center gap-3">
      <ConnectionPill />
      <div className="grid size-9 place-items-center rounded-full bg-sidebar text-xs font-semibold text-white">{initials(user.name)}</div>
      <div className="hidden text-sm leading-tight md:block">
        <div className="font-medium">{user.name}</div>
        <div className="text-xs text-muted-foreground">
          {ROLE_LABEL[user.role]} · {user.email}
        </div>
      </div>
      <button
        type="button"
        title="Cerrar sesión"
        onClick={logout}
        className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <LogOut className="size-4" />
        <span className="sr-only">Cerrar sesión</span>
      </button>
    </div>
  );
}

/** Layout con sesión: si no hay sesión manda al login. */
export function AppLayout() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-svh">
      <Sidebar role={user.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
          <MobileNav role={user.role} />
          {user.role === "director" ? <div className="flex-1" /> : <CandidateSearch />}
          <div className="ml-auto">
            <UserMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 p-4 sm:p-6">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

/** Restringe una página a ciertos roles; a los demás los manda a su inicio. */
export function RoleGate({ roles }: { roles: Role[] }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to={user.role === "director" ? "/perfiles" : "/"} replace />;
  return <Outlet />;
}
