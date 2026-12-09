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
    <main className="grid min-h-svh place-items-center bg-background p-6">
      <div className="w-full max-w-sm space-y-8">
        <Logo />
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Iniciar sesión</h1>
          <p className="text-sm text-muted-foreground">Ingresa con tu correo y contraseña.</p>
        </div>

        {!online && (
          <p className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm text-muted-foreground">
            <WifiOff className="size-4" /> Sin conexión. Conéctate para iniciar sesión.
          </p>
        )}

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!fieldErrors?.email}
            />
            {fieldErrors?.email && <p className="text-sm text-destructive">{fieldErrors.email[0]}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={!!fieldErrors?.password}
            />
            {fieldErrors?.password && <p className="text-sm text-destructive">{fieldErrors.password[0]}</p>}
          </div>
          {error && !fieldErrors && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-10 w-full" disabled={pending || !online}>
            {pending ? "Entrando…" : "Entrar"}
          </Button>
        </form>
      </div>
    </main>
  );
}
