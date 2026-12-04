import { QueryClientProvider } from "@tanstack/react-query";
import { lazy, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AppLayout, RoleGate } from "@/components/app/layout";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth";
import { queryClient } from "@/lib/queries";
import { LoginPage } from "@/pages/login";
import "./index.css";

// Cada página es su propio archivo JS (se descargan al entrar; el service worker las guarda todas).
const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));
const DashboardPage = page(() => import("@/pages/dashboard"), "DashboardPage");
const CandidatesPage = page(() => import("@/pages/candidates"), "CandidatesPage");
const CandidateDetailPage = page(() => import("@/pages/candidate-detail"), "CandidateDetailPage");
const VacanciesPage = page(() => import("@/pages/vacancies"), "VacanciesPage");
const InterviewsPage = page(() => import("@/pages/interviews"), "InterviewsPage");
const ProfilesPage = page(() => import("@/pages/profiles"), "ProfilesPage");
const ReportsPage = page(() => import("@/pages/reports"), "ReportsPage");
const TeamPage = page(() => import("@/pages/team"), "TeamPage");

// El service worker (PWA) lo registra vite-plugin-pwa: instala la app y guarda el shell para modo offline.
import { registerSW } from "virtual:pwa-register";
registerSW({ immediate: true });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {/* basename: la app vive en una subruta del dominio (p. ej. /front-1/) */}
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<AppLayout />}>
              <Route element={<RoleGate roles={["jefe_area", "reclutador"]} />}>
                <Route index element={<DashboardPage />} />
                <Route path="candidatos" element={<CandidatesPage />} />
                <Route path="candidatos/:id" element={<CandidateDetailPage />} />
                <Route path="vacantes" element={<VacanciesPage />} />
                <Route path="entrevistas" element={<InterviewsPage />} />
              </Route>
              <Route path="perfiles" element={<ProfilesPage />} />
              <Route element={<RoleGate roles={["jefe_area"]} />}>
                <Route path="reportes" element={<ReportsPage />} />
                <Route path="equipo" element={<TeamPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
