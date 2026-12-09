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
  <div className="flex min-h-svh items-center justify-center p-4">
    <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4" noValidate>
      <div className="flex justify-center"><Logo /></div>

      {!online && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <WifiOff className="h-4 w-4" /> Sin conexión. Conéctate para iniciar sesión.
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">Correo</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required
          aria-invalid={!!fieldErrors?.email} />
        {fieldErrors?.email && <p className="text-sm text-destructive">{fieldErrors.email}</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required
          aria-invalid={!!fieldErrors?.password} />
        {fieldErrors?.password && <p className="text-sm text-destructive">{fieldErrors.password}</p>}
      </div>

      {error && !fieldErrors && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" className="h-10 w-full" disabled={pending || !online}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  </div>
);

}
