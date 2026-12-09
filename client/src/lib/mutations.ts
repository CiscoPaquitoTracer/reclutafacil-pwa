import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ApiError, type FieldErrors } from "./api";

type Result = { message?: string } | void;

/**
 * Acción que modifica datos: muestra el mensaje de la API, refresca las consultas
 * y llama onSuccess (p. ej. cerrar el diálogo).
 */
export function useAction<V = void>(fn: (vars: V) => Promise<Result>, opts: { onSuccess?: () => void; successMessage?: string } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (res) => {
      const message = opts.successMessage ?? (res && res.message);
      if (message) toast.success(message);
      opts.onSuccess?.();
      await queryClient.invalidateQueries();
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Ocurrió un error.");
    },
  });
}

/** Formulario que envía sus campos a la API y muestra los errores de validación por campo. */
export function useFormAction(fn: (data: Record<string, string>) => Promise<Result>, onSuccess?: () => void) {
  const [errors, setErrors] = useState<FieldErrors>();
  const mutation = useAction(fn, {
    onSuccess: () => {
      setErrors(undefined);
      onSuccess?.();
    },
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    mutation.mutate(data, {
      onError: (err) => setErrors(err instanceof ApiError ? err.errors : undefined),
    });
  }

  return { onSubmit, pending: mutation.isPending, errors };
}
