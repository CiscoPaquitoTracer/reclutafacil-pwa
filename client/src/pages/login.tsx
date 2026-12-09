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
