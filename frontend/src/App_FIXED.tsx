// author: Javier Loncon Barria
import { lazy, Suspense, ReactNode, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Páginas
import Index from "./pages/Index";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const Admin = lazy(() => import("./pages/Admin"));
const ListarAdmins = lazy(() => import("./pages/ListarAdmins"));
const RegistrarAdmin = lazy(() => import("./pages/RegistrarAdmin"));
const ListarEmpresas = lazy(() => import("./pages/ListarEmpresas"));
const RegistrarEmpresa = lazy(() => import("./pages/RegistrarEmpresa"));
const ListarCursos = lazy(() => import("./pages/ListarCursos"));
const RegistrarCursos = lazy(() => import("./pages/RegistrarCursos"));
const ListParticipants = lazy(() => import("./pages/ListParticipants"));
const RegisterParticipants = lazy(() => import("./pages/RegisterParticipants"));
const ParticipantHistory = lazy(() => import("./pages/ParticipantHistory"));
const ParticipantesPorCurso = lazy(() => import("./pages/ParticipantesPorCurso"));
const ListarSeguimiento = lazy(() => import("./pages/ListarSeguimiento"));
const SeguimientoCursos = lazy(() => import("./pages/SeguimientoCursos"));
const VistaEmpresa = lazy(() => import("./pages/VistaEmpresa"));
const MisCursosParticipante = lazy(() => import("./pages/MisCursosParticipante"));
const MisCertificadosParticipante = lazy(() => import("./pages/MisCertificadosParticipante"));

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
    const isValid = data.exp > now;
    
    // Debug: Log para ver qué está pasando
    if ((import.meta as any)?.env?.DEV) {
      console.log('[Token Validation]', {
        exp: data.exp,
        now: now,
        diff: data.exp - now,
        isValid: isValid,
        expDate: new Date(data.exp * 1000).toISOString()
      });
    }
    
    return isValid;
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
    const checkAuth = () => {
      const token = localStorage.getItem("accessToken");
      
      if (!token) {
        console.log('[RequireAuth] No token found');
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
    };

    checkAuth();
  }, []); // Solo ejecutar una vez al montar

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

  if (!isTokenValid(token)) {
    console.log('[RequireRole] Token invalid');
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

  console.log('[RequireRole]', {
    allowedRoles,
    userRole: role,
    isAllowed: role && allowedRoles.includes(role)
  });

  if (!role || !allowedRoles.includes(role)) {
    console.log('[RequireRole] Role not allowed, redirecting to home');
    return <Navigate to={getHomePathByRole(role)} replace />;
  }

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
              <RequireAuth>
                <RequireRole allowedRoles={["EMPRESA"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <VistaEmpresa />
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
                  <Suspense fallback={<div>Cargando...</div>}>
                    <AdminDashboard />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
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
            path="/admin/listar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <ListarAdmins />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/admin/registrar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <RegistrarAdmin />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/empresas/listar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <ListarEmpresas />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/empresas/registrar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <RegistrarEmpresa />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/cursos/listar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <ListarCursos />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/cursos/registrar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <RegistrarCursos />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/participantes/listar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <ListParticipants />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/participantes/registrar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <RegisterParticipants />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/participantes/historial/:rutUsuario"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <ParticipantHistory />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/cursos/:codigoCurso/participantes"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <ParticipantesPorCurso />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/seguimiento/listar"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <ListarSeguimiento />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/seguimiento/:idRegistro"
            element={
              <RequireAuth>
                <RequireRole allowedRoles={["ADMIN"]}>
                  <Suspense fallback={<div>Cargando...</div>}>
                    <SeguimientoCursos />
                  </Suspense>
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route path="/" element={<Login />} />
          <Route path="/index" element={<Index />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
