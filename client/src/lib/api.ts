/** Prefijo de la API en el mismo dominio (nginx lo enruta al contenedor de la API). */
export const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

const TOKEN_KEY = "rf_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export type FieldErrors = Record<string, string[] | undefined>;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: FieldErrors,
  ) {
    super(message);
  }
}

export const OFFLINE_MESSAGE = "Sin conexión: los cambios se podrán hacer cuando vuelva el internet.";

/** Se llama cuando el token venció o la cuenta ya no existe. */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => {
  onUnauthorized = fn;
};

async function request(path: string, init: RequestInit = {}) {
  const method = (init.method ?? "GET").toUpperCase();
  // Sin conexión solo se consulta (desde la caché del service worker); no se modifica nada.
  if (method !== "GET" && !navigator.onLine) throw new ApiError(0, OFFLINE_MESSAGE);

  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, navigator.onLine ? "No se pudo contactar al servidor." : OFFLINE_MESSAGE);
  }

  if (res.status === 401 && path !== "/auth/login") onUnauthorized();
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.message ?? "Ocurrió un error.", body.errors);
  }
  return res;
}

export const api = {
  get: async <T>(path: string) => (await request(path)).json() as Promise<T>,
  send: async <T = { message?: string }>(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) =>
    (await request(path, { method, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) })).json() as Promise<T>,
  blob: async (path: string) => (await request(path)).blob(),
};
