// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import {
  Home,
  ChevronDown,
  Facebook,
  Instagram,
  Linkedin,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type DecodedToken = {
  rut_usuario?: string;
  role?: string;
};

const decodeAccessToken = (): DecodedToken | null => {
  try {
    const token = localStorage.getItem("accessToken");
    if (!token) return null;

    const [, payload] = token.split(".");
    if (!payload) return null;

    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const data = JSON.parse(json) as DecodedToken;
    return data;
  } catch (error) {
    console.error("Error decodificando accessToken:", error);
    return null;
  }
};

const Header = () => {
  const navigate = useNavigate();
  const decoded = decodeAccessToken();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const displayRut = decoded?.rut_usuario || "-";
  const displayRole = decoded?.role || "";

  let homePath = "/panel";
  if (displayRole === "EMPRESA") {
    homePath = "/vista-empresa";
  } else if (displayRole === "ADMIN") {
    homePath = "/panel";
  } else if (displayRole === "PARTICIPANTE") {
    homePath = "/participante/mis-cursos";
  }

  // Cierre de sesión real: limpiamos token JWT y volvemos al Login
  const handleLogout = () => {
    try {
      localStorage.removeItem("accessToken");
    } catch (e) {
      console.error("Error limpiando accessToken al cerrar sesión:", e);
    }
    navigate("/");
  };

  return (
    <header className="bg-primary text-white bg-[url('https://carro.syc-chile.cl/wp-content/uploads/2020/08/imagen-footer.png')] bg-cover bg-center">
      <div className="container mx-auto px-4">
        {/* Desktop Header */}
        <div className="pb-4 pt-2 flex items-center justify-between">
          {/* Logo */}
          <Link
            to="/panel"
            className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-none hover:opacity-90 transition-opacity flex-shrink-0"
          >
            <span className="text-accent">SYC</span>{" "}
            <span className="text-white">Chile</span>
          </Link>

          {/* Desktop Navigation - Hidden on mobile */}
          <nav className="hidden lg:flex items-center gap-2 xl:gap-3 flex-1 justify-center">
            <Link
              to={homePath}
              className="flex items-center gap-2 text-white hover:text-accent transition-colors"
            >
              <Home className="w-5 h-5 text-accent" />
              <span>Inicio</span>
            </Link>
            {displayRole === "PARTICIPANTE" && (
              <>
                <Link
                  to="/participante/mis-cursos"
                  className="text-white hover:text-accent transition-colors"
                >
                  Mis Cursos
                </Link>
                <Link
                  to="/participante/mis-certificados"
                  className="text-white hover:text-accent transition-colors"
                >
                  Mis Certificados
                </Link>
              </>
            )}
            {displayRole === "ADMIN" && (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-white hover:text-accent hover:bg-transparent flex items-center gap-1"
                    >
                      <ChevronDown className="w-5 h-5 text-accent" />
                      <span>Seguimiento</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem asChild>
                      <Link to="/seguimiento-cursos">Registrar Seguimiento</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/listar-seguimiento">Listar Seguimiento</Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-white hover:text-accent hover:bg-transparent flex items-center gap-1"
                    >
                      <ChevronDown className="w-5 h-5 text-accent" />
                      <span>Empresa</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>
                      <a href="/registrar-empresa">
                        Registrar Empresa y Representante
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/listar-empresas")}
                    >
                      Listado de Empresas y Representante
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Este es el CATÁLOGO (Tabla 'curso') */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-white hover:text-accent hover:bg-transparent flex items-center gap-1"
                    >
                      <ChevronDown className="w-5 h-5 text-accent" />
                      <span>Cursos</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem asChild>
                      <Link to="/registrar-cursos">Registrar Cursos</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/listar-cursos">Listar Cursos</Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-white hover:text-accent hover:bg-transparent flex items-center gap-1"
                    >
                      <ChevronDown className="w-5 h-5 text-accent" />
                      <span>Participantes</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem asChild>
                      <Link to="/registrar-participantes">
                        Registrar Participantes
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/listar-participantes">
                        Listado de participantes
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="text-white hover:text-accent hover:bg-transparent flex items-center gap-1"
                    >
                      <ChevronDown className="w-5 h-5 text-accent" />
                      <span>Usuarios Admin</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>
                      <a href="/registrar-admin">Registrar Administradores</a>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/listar-admin")}
                    >
                      Listado de Administradores
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                  {/* 1. Botón de Cerrar Sesión (Color Amarillo) */}
                </DropdownMenu>
              </>
            )}
          </nav>

          {/* Desktop Right Side - Hidden on mobile */}
          <div className="hidden lg:flex flex-col items-end justify-end flex-shrink-0 gap-2">
            {/* Redes sociales alineadas */}
            <div className="flex items-center gap-3">
              <a
                href="https://www.facebook.com/sycchileconsultoriaycapacitacion"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity flex items-center justify-center"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="https://www.instagram.com/sycchile/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity flex items-center justify-center"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="https://www.linkedin.com/company/sycchile/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity flex items-center justify-center"
              >
                <Linkedin className="w-5 h-5" />
              </a>
            </div>

            {/* User Info + botón de salir */}
            <div className="flex items-center gap-3">
              <div className="text-right text-sm">
                <span className="text-white">Usuario: </span>
                <span className="text-accent font-semibold">
                  {displayRut}
                  {displayRole ? ` (${displayRole})` : ""}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="border-accent text-accent bg-white hover:bg-accent hover:text-white flex items-center gap-1"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
              </Button>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden text-white p-2 hover:text-accent transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu - Shown when mobileMenuOpen is true */}
        {mobileMenuOpen && (
          <div className="lg:hidden pb-4 border-t border-white/20 pt-4">
            {/* User Info Mobile */}
            <div className="mb-4 pb-4 border-b border-white/20">
              <div className="text-sm mb-3">
                <span className="text-white">Usuario: </span>
                <span className="text-accent font-semibold">
                  {displayRut}
                  {displayRole ? ` (${displayRole})` : ""}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="border-accent text-accent bg-white hover:bg-accent hover:text-white flex items-center gap-1 w-full justify-center"
                onClick={handleLogout}
              >
                <LogOut className="w-4 h-4" />
                <span>Salir</span>
              </Button>
            </div>

            {/* Mobile Navigation */}
            <nav className="flex flex-col gap-3">
              <Link
                to={homePath}
                className="flex items-center gap-2 text-white hover:text-accent transition-colors py-2"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Home className="w-5 h-5 text-accent" />
                <span>Inicio</span>
              </Link>
              {displayRole === "PARTICIPANTE" && (
                <>
                  <Link
                    to="/participante/mis-cursos"
                    className="text-white hover:text-accent transition-colors py-2 pl-7"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Mis Cursos
                  </Link>
                  <Link
                    to="/participante/mis-certificados"
                    className="text-white hover:text-accent transition-colors py-2 pl-7"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Mis Certificados
                  </Link>
                </>
              )}
              {displayRole === "ADMIN" && (
                <>
                  {/* Seguimiento */}
                  <div className="border-l-2 border-accent pl-4">
                    <div className="text-accent font-semibold mb-2">Seguimiento</div>
                    <Link
                      to="/seguimiento-cursos"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Registrar Seguimiento
                    </Link>
                    <Link
                      to="/listar-seguimiento"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Listar Seguimiento
                    </Link>
                  </div>

                  {/* Empresa */}
                  <div className="border-l-2 border-accent pl-4">
                    <div className="text-accent font-semibold mb-2">Empresa</div>
                    <Link
                      to="/registrar-empresa"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Registrar Empresa y Representante
                    </Link>
                    <Link
                      to="/listar-empresas"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Listado de Empresas y Representante
                    </Link>
                  </div>

                  {/* Cursos */}
                  <div className="border-l-2 border-accent pl-4">
                    <div className="text-accent font-semibold mb-2">Cursos</div>
                    <Link
                      to="/registrar-cursos"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Registrar Cursos
                    </Link>
                    <Link
                      to="/listar-cursos"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Listar Cursos
                    </Link>
                  </div>

                  {/* Participantes */}
                  <div className="border-l-2 border-accent pl-4">
                    <div className="text-accent font-semibold mb-2">Participantes</div>
                    <Link
                      to="/registrar-participantes"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Registrar Participantes
                    </Link>
                    <Link
                      to="/listar-participantes"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Listado de participantes
                    </Link>
                  </div>

                  {/* Usuarios Admin */}
                  <div className="border-l-2 border-accent pl-4">
                    <div className="text-accent font-semibold mb-2">Usuarios Admin</div>
                    <Link
                      to="/registrar-admin"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Registrar Administradores
                    </Link>
                    <Link
                      to="/listar-admin"
                      className="block text-white hover:text-accent transition-colors py-2 pl-3"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Listado de Administradores
                    </Link>
                  </div>
                </>
              )}
            </nav>

            {/* Social Media Mobile */}
            <div className="flex justify-center gap-4 mt-6 pt-4 border-t border-white/20">
              <a
                href="https://www.facebook.com/sycchileconsultoriaycapacitacion"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <Facebook className="w-6 h-6" />
              </a>
              <a
                href="https://www.instagram.com/sycchile/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <Instagram className="w-6 h-6" />
              </a>
              <a
                href="https://www.linkedin.com/company/sycchile/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-80 transition-opacity"
              >
                <Linkedin className="w-6 h-6" />
              </a>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;