import { useEffect, useRef } from "react";
import { WifiOff } from "lucide-react";
import { toast } from "sonner";
import { useOnline } from "@/lib/use-online";

/**
 * Modo OFFLINE: avisa en la interfaz que no hay conexión. Mientras tanto se muestran
 * los últimos datos consultados (caché del service worker) y los cambios se bloquean.
 */
export function OfflineBanner() {
  const online = useOnline();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) wasOffline.current = true;
    else if (wasOffline.current) {
      wasOffline.current = false;
      toast.success("Conexión restablecida. Los datos se actualizaron.");
    }
  }, [online]);

  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-center text-sm font-medium text-amber-950">
      <WifiOff className="size-4 shrink-0" />
      <span>
        Sin conexión. Estás viendo la última información guardada; los cambios se habilitan al volver el internet.
      </span>
    </div>
  );
}

/** Pastilla de estado junto al usuario (visible en todo momento). */
export function ConnectionPill() {
  const online = useOnline();
  return (
    <span
      className={
        online
          ? "hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 sm:inline-flex"
          : "inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800"
      }
    >
      <span className={online ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-amber-500"} />
      {online ? "En línea" : "Fuera de línea"}
    </span>
  );
}
