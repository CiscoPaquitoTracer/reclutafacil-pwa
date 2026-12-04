import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { WifiOff } from "lucide-react";
import { Logo } from "@/components/app/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, type FieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useOnline } from "@/lib/use-online";

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const online = useOnline();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>();

  if (user) return <Navigate to={user.role === "director" ? "/perfiles" : "/"} replace />;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    setFieldErrors(undefined);
    try {
      await login(String(form.get("email") ?? ""), String(form.get("password") ?? ""));
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo iniciar sesión.");
      if (err instanceof ApiError) setFieldErrors(err.errors);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <Logo className="text-white" />
        <div className="max-w-md space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight text-white">Organiza, conecta y contrata mejor.</h1>
          <p className="text-sidebar-foreground/80">
            Centraliza a tus candidatos, conoce en qué etapa está cada uno y no vuelvas a olvidar una entrevista.
          </p>
        </div>
        <p className="text-xs text-sidebar-foreground/60">Capital Humano · Instálala en tu teléfono o computadora</p>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6">
          <Logo className="text-sidebar lg:hidden" />
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight">Iniciar sesión</h2>
            <p className="text-sm text-muted-foreground">Accede al panel de reclutamiento.</p>
          </div>
          {!online && (
            <p className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <WifiOff className="size-4 shrink-0" /> Sin conexión. Necesitas internet para iniciar sesión.
            </p>
          )}
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Correo</Label>
              <Input id="email" name="email" type="email" autoComplete="username" required className="h-10" aria-invalid={!!fieldErrors?.email} />
              {fieldErrors?.email && <p className="text-xs text-destructive">{fieldErrors.email[0]}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="h-10"
                aria-invalid={!!fieldErrors?.password}
              />
              {fieldErrors?.password && <p className="text-xs text-destructive">{fieldErrors.password[0]}</p>}
            </div>
            {error && !fieldErrors && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="h-10 w-full" disabled={pending || !online}>
              {pending ? "Entrando…" : "Entrar"}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
