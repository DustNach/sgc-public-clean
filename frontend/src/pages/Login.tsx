// author: Javier Ignacio Loncon Barria
import { useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "sonner";
import { Mail, MessageCircle } from "lucide-react";
import Footer from "@/components/Layout/Footer";
import { cleanRut, validateRut } from "@/utils/rutValidation";
import { apiRequest } from "@/lib/apiClient";
import { storeTokens, getSecurityContext, hasPermission } from "@/lib/security";
// --- Mock del Header ---
const Header = () => (
  // Nota: Agregué bg-primary/90 para darle un toque sutil de transparencia si lo deseas, 
  // si no, déjalo como estaba.
  <header className="h-16 bg-primary text-primary-foreground flex items-center p-4 shadow-md z-10 relative">
    <h1 className="text-xl font-bold">SyC Chile Capacitaciones</h1>
  </header>
);
// ----------------------

const Login = () => {
  const [rut, setRut] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const rutValidation = validateRut(rut);
      if (!rutValidation.valid) {
        toast.error(rutValidation.message);
        setIsLoading(false);
        return;
      }

      const passwordToSend = password.normalize("NFKC").trim();

      const cleaned = cleanRut(rut);
      const cuerpo = cleaned.slice(0, -1);
      const dv = cleaned.slice(-1);
      const normalizedRut = `${cuerpo}-${dv}`; // 11111111-1
      const rutToSend = normalizedRut.normalize("NFKC").trim().toUpperCase();

      if ((import.meta as any)?.env?.DEV) {
        console.log("[login] rut_usuario:", rutToSend);
        console.log("[login] password length:", passwordToSend.length);
      }

      localStorage.removeItem("accessToken");

      const response = await apiRequest("/api/v1/auth/login/", {
        method: "POST",
        withJson: true,
        skipAuth: true,
        body: JSON.stringify({
          rut_usuario: rutToSend,
          password: passwordToSend,
        }),
      });

      if (!response.ok) {
        if (response.status === 401) {
          toast.error("RUT o contraseña incorrectos.");
        } else {
          toast.error(
            `Error al iniciar sesión (código ${response.status}). Intente nuevamente.`
          );
        }
        setIsLoading(false);
        return;
      }

      const data = await response.json();
      
      // Validar y almacenar tokens de forma segura
      if (data?.access && data?.refresh) {
        try {
          storeTokens(data.access, data.refresh, {
            rut_usuario: data.rut_usuario || rutToSend,
            username: data.username || rutToSend
          });
        } catch (error) {
          console.error('Error al almacenar tokens:', error);
          toast.error('Error de seguridad en la autenticación');
          setIsLoading(false);
          return;
        }
      } else {
        toast.error('Respuesta de autenticación inválida');
        setIsLoading(false);
        return;
      }

      // Obtener contexto de seguridad y redirigir según rol
      const securityContext = getSecurityContext();
      if (!securityContext.isAuthenticated || !securityContext.user) {
        toast.error('Error de autenticación');
        setIsLoading(false);
        return;
      }

      const role = securityContext.user.role;
      let target = "/panel";
      
      // Validar permisos según rol
      if (role === "EMPRESA" && hasPermission("EMPRESA", role)) {
        target = "/vista-empresa";
      } else if (role === "ADMIN" && hasPermission("ADMIN", role)) {
        target = "/panel";
      } else if (role === "PARTICIPANTE" && hasPermission("PARTICIPANTE", role)) {
        target = "/participante/mis-cursos";
      } else {
        toast.error('Rol de usuario no reconocido');
        setIsLoading(false);
        return;
      }

      toast.success("¡Bienvenido!");
      // Forzar recarga completa para que RequireAuth detecte el nuevo token
      window.location.href = target;
    } catch (error) {
      console.error("Error de red al iniciar sesión:", error);
      toast.error("Error de red al intentar iniciar sesión.");
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="flex flex-col min-h-screen bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(/Imagen_Fondo_Sitio.webp)` }}
    >


      <Header />

      <main className="flex-1 flex items-center justify-center p-4 z-10 relative">

        <Card className="w-full max-w-md shadow-2xl border-primary/20"> 
          
          <CardHeader className="bg-primary text-primary-foreground rounded-t-lg">
            <CardTitle className="text-center text-2xl">
              Iniciar Sesión
            </CardTitle>
            <CardDescription className="text-center text-primary-foreground/80 pt-1">
              Acceso al sistema
            </CardDescription>
          </CardHeader>

          {/* Agregamos bg-background/95 a CardContent para asegurar que el formulario sea legible sobre la imagen */}
          <CardContent className="pt-6 bg-background/95">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="rut_usuario">RUT Usuario</Label>
                <Input
                  id="rut_usuario"
                  value={rut}
                  onChange={(e) => setRut(e.target.value)}
                  placeholder="Ej: 11.111.111-1"
                  required
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contrasena">Contraseña</Label>
                <Input
                  id="contrasena"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="******"
                  required
                  disabled={isLoading}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? "Ingresando..." : "Ingresar"}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="flex flex-col items-center pt-6 border-t bg-background/95 rounded-b-lg">
            <p className="text-sm text-muted-foreground mb-4">
              ¿Olvidaste tu contraseña? Contáctanos:
            </p>
            <div className="flex gap-4 w-full">
              <Button asChild variant="outline" className="w-full">
                <a
                  href="https://wa.me/56947821114"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              </Button>

              <Button asChild variant="outline" className="w-full">
                <a
                  href="mailto:capacitacion@sycchile.com"
                  className="flex items-center gap-2"
                >
                  <Mail className="h-4 w-4" />
                  Correo
                </a>
              </Button>
            </div>
          </CardFooter>
        </Card>
      </main>
      
      {/* Footer con fondo sólido para legibilidad o transparente si prefieres */}
      <div className="z-10 relative">
          <Footer />
      </div>
    </div>
  );
};

export default Login;