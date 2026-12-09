import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, setUnauthorizedHandler, tokenStore } from "./api";
import type { Role, SessionUser } from "./types";

const USER_KEY = "rf_user";

type AuthValue = {
  user: SessionUser | null;
  logout: () => void;
};

const AuthContext = createContext<AuthValue | null>(null);

function readStoredUser(): SessionUser | null {
  try {
    return tokenStore.get() ? (JSON.parse(localStorage.getItem(USER_KEY) ?? "null") as SessionUser | null) : null;
  } catch {
    return null;
  }
}

export const ROLE_LABEL: Record<Role, string> = {
  jefe_area: "Jefe de área",
  reclutador: "Reclutador",
  director: "Director de departamento",
};

/**
 * La sesión se guarda en el dispositivo para que la PWA abra sin conexión.
 * Con conexión, se confirma contra la API (/auth/me) al iniciar.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<SessionUser | null>(readStoredUser);

  const logout = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    queryClient.clear();
    // Las lecturas guardadas para modo sin conexión son de esta cuenta: se borran.
    if ("caches" in window) void caches.delete("api-lecturas");
    setUser(null);
  }, [queryClient]);

  const save = (u: SessionUser) => {
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  };

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (tokenStore.get() && navigator.onLine) {
      api
        .get<{ user: SessionUser }>("/auth/me")
        .then((r) => save(r.user))
        .catch(() => {});
    }
  }, [logout]);

  const value = useMemo(() => ({ user, logout }), [user, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth fuera de AuthProvider");
  return ctx;
}

/** Usuario en sesión (las páginas protegidas solo se muestran con sesión). */
export function useUser() {
  const { user } = useAuth();
  if (!user) throw new Error("Sin sesión");
  return user;
}
