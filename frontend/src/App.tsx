// author: Javier Loncon Barria
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect, Suspense } from "react";
import type { ReactNode } from "react";

import Admin from "./pages/Admin";
import AdminDashboard from "./pages/AdminDashboard";
import Index from "./pages/Index";
import RegistrarEmpresa from "./pages/RegistrarEmpresa";
import RegisterParticipants from "./pages/RegisterParticipants";
import SeguimientoCursos from "./pages/SeguimientoCursos";
import ListarSeguimiento from "./pages/ListarSeguimiento";
import ListParticipants from "./pages/ListParticipants";
import ListarEmpresas from "./pages/ListarEmpresas";
import RegistrarAdmin from "./pages/RegistrarAdmin";
import ListarAdmin from "./pages/ListarAdmins";
import RegistrarCursos from "./pages/RegistrarCursos";
import ListarCursos from "./pages/ListarCursos";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import VistaEmpresa from "./pages/VistaEmpresa";
import MisCursosParticipante from "./pages/MisCursosParticipante";
import MisCertificadosParticipante from "./pages/MisCertificadosParticipante";
import ParticipantHistory from "./pages/ParticipantHistory";
import ParticipantesPorCurso from "./pages/ParticipantesPorCurso";

const queryClient = new QueryClient();

const isTokenValid = (token: string | null): boolean => {
  if (!token) return false;
  try {
    const [, payload] = token.split(".");
    if (!payload) return false;

    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const data = JSON.parse(json) as { exp?: number };

    if (!data.exp) return true;

    const now = Math.floor(Date.now() / 1000);
    return data.exp > now;
  } catch (error) {
    console.error("Error decodificando accessToken en RequireAuth:", error);
    return false;
  }
};

type DecodedToken = {
  role?: string;
  rut_usuario?: string;
};

const decodeAccessToken = (token: string | null): DecodedToken | null => {
  if (!token) return null;
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;

    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json) as DecodedToken;
  } catch (error) {
    console.error("Error decodificando accessToken:", error);
    return null;
  }
};

const getHomePathByRole = (role?: string) => {
  if (role === "ADMIN") return "/panel";
  if (role === "EMPRESA") return "/vista-empresa";
  if (role === "PARTICIPANTE") return "/participante/mis-cursos";
  return "/panel";
};

const RequireAuth = ({ children }: { children: ReactNode }) => {
  const [isValid, setIsValid] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    console.log('[RequireAuth] Checking authentication...');
    const token = localStorage.getItem("accessToken");
    
    if (!token) {
      console.log('[RequireAuth] No token found, redirecting to login');
      setIsValid(false);
      setIsChecking(false);
      return;
    }

    const valid = isTokenValid(token);
    console.log('[RequireAuth] Token validation result:', valid);
    
    if (!valid) {
      console.log('[RequireAuth] Token invalid, clearing storage');
      try {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      } catch (e) {
        console.error("Error limpiando tokens en RequireAuth:", e);
      }
    }
    
    setIsValid(valid);
    setIsChecking(false);
  }, []); // Solo validar al montar el componente

  if (isChecking || isValid === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Verificando sesión...</p>
        </div>
      </div>
    );
  }

  if (!isValid) {
    console.log('[RequireAuth] Redirecting to login');
    return <Navigate to="/" replace />;
  }

  console.log('[RequireAuth] Authentication successful, rendering children');
  return <>{children}</>;
};

const RequireRole = ({
  allowedRoles,
  children,
}: {
  allowedRoles: string[];
  children: ReactNode;
}) => {
  const token = localStorage.getItem("accessToken");

  console.log('[RequireRole] Checking role authorization...', { allowedRoles });

  if (!isTokenValid(token)) {
    console.log('[RequireRole] Token invalid, redirecting to login');
    if (token) {
      try {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      } catch (e) {
        console.error("Error limpiando accessToken en RequireRole:", e);
      }
    }
    return <Navigate to="/" replace />;
  }

  const decoded = decodeAccessToken(token);
  const role = decoded?.role;

  console.log('[RequireRole] User role:', role, 'Allowed roles:', allowedRoles);

  if (!role || !allowedRoles.includes(role)) {
    console.log('[RequireRole] Role not authorized, redirecting to home');
    return <Navigate to={getHomePathByRole(role)} replace />;
  }

  console.log('[RequireRole] Role authorized, rendering children');
  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <BrowserRouter>
        <Routes>
          <Route
            path="/participante/mis-cursos"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["PARTICIPANTE"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <MisCursosParticipante />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/participante/mis-certificados"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["PARTICIPANTE"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <MisCertificadosParticipante />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/vista-empresa"
            element={
              <RequireRole allowedRoles={["EMPRESA", "ADMIN"]}>
                <VistaEmpresa />
              </RequireRole>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <Admin />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/panel"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Index />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard/*"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <AdminDashboard />
              </RequireRole>
            }
          />
          <Route path="/" element={<Login />} />
          <Route
            path="/listar-empresas"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <ListarEmpresas />
              </RequireRole>
            }
          />

          {/* --- RUTAS DE EMPRESAS Y USUARIOS --- */}
          <Route
            path="/registrar-empresa"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegistrarEmpresa />
              </RequireRole>
            }
          />
          <Route
            path="/registrar-empresa/:rut_empresa"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegistrarEmpresa />
              </RequireRole>
            }
          />
          <Route
            path="/editar-usuario/:rut_usuario"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegistrarEmpresa />
              </RequireRole>
            }
          />

          {/* --- RUTAS DE PARTICIPANTES ACTUALIZADAS --- */}
          <Route
            path="/registrar-participantes"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegisterParticipants />
              </RequireRole>
            }
          />
          <Route
            path="/editar-participante/:rut_usuario"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegisterParticipants />
              </RequireRole>
            }
          />

          {/* --- RUTAS DE SEGUIMIENTO (CORREGIDAS) --- */}
          <Route
            path="/seguimiento-cursos"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <SeguimientoCursos />
              </RequireRole>
            }
          />
          {/* 1. CORRECCIÓN: Esta ruta ahora apunta al componente y path correctos */}
          <Route
            path="/seguimiento-cursos/:id_registro"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <SeguimientoCursos />
              </RequireRole>
            }
          />
          <Route
            path="/listar-seguimiento"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <ListarSeguimiento />
              </RequireRole>
            }
          />

          {/* --- RUTAS DE LISTAR PARTICIPANTES --- */}
          <Route
            path="/listar-participantes"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <ListParticipants />
              </RequireRole>
            }
          />

          <Route
            path="/editar-admin/:rut_usuario"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegistrarAdmin />
              </RequireRole>
            }
          />

          {/* --- RUTAS DE HISTORIAL DE PARTICIPANTES --- */}
          <Route
            path="/historial-participante/:rut_usuario"
            element={
              <RequireRole allowedRoles={["ADMIN", "PARTICIPANTE"]}>
                <ParticipantHistory />
              </RequireRole>
            }
          />

          {/* --- RUTAS DE CURSOS (CORREGIDAS) --- */}
          <Route
            path="/registrar-cursos"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegistrarCursos />
              </RequireRole>
            }
          />
          <Route
            path="/registrar-cursos/:codigo_curso"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegistrarCursos />
              </RequireRole>
            }
          />
          <Route
            path="/participantes-curso/:codigo_curso"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <ParticipantesPorCurso />
              </RequireRole>
            }
          />
          <Route
            path="/listar-cursos"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <ListarCursos />
              </RequireRole>
            }
          />

          {/* --- RUTAS DE ADMIN --- */}
          <Route
            path="/registrar-admin"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <RegistrarAdmin />
              </RequireRole>
            }
          />
          <Route
            path="/listar-admin"
            element={
              <RequireRole allowedRoles={["ADMIN"]}>
                <ListarAdmin />
              </RequireRole>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;