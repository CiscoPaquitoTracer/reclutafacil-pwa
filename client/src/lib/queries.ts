import { QueryClient, useQuery } from "@tanstack/react-query";
import { api } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Sin conexión también se intenta la petición: el service worker responde con lo guardado.
      networkMode: "offlineFirst",
      staleTime: 15_000,
      retry: 1,
    },
    mutations: { networkMode: "always" },
  },
});

/** Lectura de la API; la llave es la propia ruta (así invalidar todo refresca cada página). */
export function useApi<T>(path: string, enabled = true) {
  return useQuery({ queryKey: [path], queryFn: () => api.get<T>(path), enabled });
}
