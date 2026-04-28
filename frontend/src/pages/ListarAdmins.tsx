// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
// ListarAdministradores.tsx
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { getAuthHeaders } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "@/lib/apiConfig";

// --- Tipos de datos ---
// (Mantenemos los tipos y mocks para que otros archivos puedan importarlos)
type Usuario = {
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  telefono?: string;
  correo?: string;
  id_tipo_usuario: number;
};

type Empresa = {
  rut_empresa: string;
  razon_social: string;
  rut_usuario_representante?: string | null;
};

const tipoUsuarioMap: { [key: number]: string } = {
  1: "Administrador",
  2: "Cliente / Empresa",
  3: "Participante",
};

const PAGE_SIZE = 10;

// --- CAMBIO: Nombre del componente ---
const ListarAdministradores = () => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // --- CAMBIO: Solo un término de búsqueda ---
  const [searchTermAdmin, setSearchTermAdmin] = useState("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<
    "rut_usuario" | "nombre" | "correo" | "telefono"
  >("rut_usuario");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const navigate = useNavigate();

  useEffect(() => {
    const fetchAdmins = async () => {
      setIsLoading(true);
      try {
        const headers = getAuthHeaders();

        const response = await fetch(
          `${API_BASE_URL}/usuarios/?id_tipo_usuario=1`,
          { headers }
        );

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para ver administradores. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al obtener administradores (código ${response.status}).`
            );
          }
          setUsuarios([]);
          return;
        }

        const json = await response.json();
        const data: Usuario[] = Array.isArray(json)
          ? json
          : (json as { results?: Usuario[] }).results || [];

        setUsuarios(data);
      } catch (error) {
        console.error("Error al obtener administradores:", error);
        toast.error("Error de red al obtener los administradores.");
        setUsuarios([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAdmins();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchTermAdmin]);

  // --- Lógica de Handlers Simplificada ---
  const handleEditAdmin = (rut_usuario: string) => {
    console.log("Editando Administrador:", rut_usuario);
    // --- CAMBIO: Ruta directa a la edición de usuario ---
    navigate(`/editar-admin/${rut_usuario}`);
  };

  const handleDeleteAdmin = async (rut_usuario: string) => {
    const confirmed = window.confirm(
      "¿Estás seguro de que deseas eliminar este administrador?"
    );
    if (!confirmed) return;

    try {
      const headers = getAuthHeaders();
      const response = await fetch(
        `${API_BASE_URL}/usuarios/${encodeURIComponent(rut_usuario)}/`,
        {
          method: "DELETE",
          headers,
        }
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error(
            "No autorizado para eliminar administradores. Inicia sesión nuevamente."
          );
        } else {
          toast.error(
            `Error al eliminar administrador (código ${response.status}).`
          );
        }
        return;
      }

      setUsuarios((prev) => prev.filter((u) => u.rut_usuario !== rut_usuario));
      toast.success("Administrador eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar administrador:", error);
      toast.error("Error de red al eliminar el administrador.");
    }
  };

  // --- **** LÓGICA DE FILTRADO (SOLO ADMINS) **** ---
  const filteredAdmins = usuarios.filter((usuario) => {
    // --- CAMBIO: Filtro principal por id_tipo_usuario ---
    if (usuario.id_tipo_usuario !== 1) {
      return false;
    }

    const search = searchTermAdmin.toLowerCase();
    const nombreCompleto =
      `${usuario.nombres} ${usuario.apellidos}`.toLowerCase();

    return (
      usuario.rut_usuario.toLowerCase().includes(search) ||
      nombreCompleto.includes(search) ||
      (usuario.correo && usuario.correo.toLowerCase().includes(search))
    );
  });
  // --- **** FIN DE LA SECCIÓN CRÍTICA **** ---

  // --- ORDENAMIENTO: valor base según columna seleccionada (sortKey) ---
  const getSortValue = (usuario: Usuario) => {
    if (sortKey === "rut_usuario")
      return usuario.rut_usuario.toLowerCase();
    if (sortKey === "nombre")
      return `${usuario.nombres} ${usuario.apellidos}`.toLowerCase();
    if (sortKey === "correo") return (usuario.correo || "").toLowerCase();
    if (sortKey === "telefono")
      return (usuario.telefono || "").toLowerCase();
    return usuario.rut_usuario.toLowerCase();
  };

  // --- Ordena la lista filtrada según sortKey y sortDirection ---
  const sortedAdmins = [...filteredAdmins].sort((a, b) => {
    const aVal = getSortValue(a) as string;
    const bVal = getSortValue(b) as string;

    if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  // --- PAGINACIÓN: calcula página actual y rango de administradores a mostrar ---
  const totalItems = sortedAdmins.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const currentPageAdmins = sortedAdmins.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  // --- Maneja clics en encabezados para cambiar columna y dirección de orden ---
  const handleSort = (
    key: "rut_usuario" | "nombre" | "correo" | "telefono"
  ) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-3 py-12">
        {isLoading && (
          <div className="mb-4 text-sm text-muted-foreground">
            Cargando administradores...
          </div>
        )}
        {/* --- CAMBIO: Se eliminó la estructura de Tabs --- */}
        <div className="border bg-card rounded-2xl shadow-lg border-none">
          <div className="flex flex-col space-y-1.5 bg-syc-blue-dark rounded-t-2xl p-4">
            {/* --- CAMBIO: Títulos actualizados --- */}
            <h2 className="text-xl font-bold text-accent">
              Control de Administradores
            </h2>
            <p className="text-sm text-accent/80">
              Listado de usuarios con permisos de administrador
            </p>
          </div>
          <div className="p-6">
            {/* --- Buscador --- */}
            <div className="mb-4">
              <Label htmlFor="searchAdmin">
                Buscar Administrador (RUT, Nombre, Correo)
              </Label>
              <Input
                id="searchAdmin"
                value={searchTermAdmin}
                onChange={(e) => setSearchTermAdmin(e.target.value)}
                placeholder="Ingrese RUT, nombre, apellido o correo..."
              />
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted">
                    {/* --- CAMBIO: Cabeceras de tabla simplificadas --- */}
                    <TableHead>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1"
                        onClick={() => handleSort("rut_usuario")}
                      >
                        RUT Administrador
                        {sortKey === "rut_usuario" && (
                          <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                        )}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1"
                        onClick={() => handleSort("nombre")}
                      >
                        Nombre Completo
                        {sortKey === "nombre" && (
                          <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                        )}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1"
                        onClick={() => handleSort("correo")}
                      >
                        Correo
                        {sortKey === "correo" && (
                          <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                        )}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1"
                        onClick={() => handleSort("telefono")}
                      >
                        Teléfono
                        {sortKey === "telefono" && (
                          <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                        )}
                      </button>
                    </TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {/* --- CAMBIO: Mapeo de filteredAdmins --- */}
                  {currentPageAdmins.map((admin, index) => {
                    return (
                      <TableRow
                        key={admin.rut_usuario}
                        className={index % 2 === 0 ? "bg-secondary/30" : ""}
                      >
                        <TableCell className="font-mono">
                          {admin.rut_usuario}
                        </TableCell>
                        <TableCell className="font-medium">{`${admin.nombres} ${admin.apellidos}`}</TableCell>
                        <TableCell
                          className="max-w-xs truncate"
                          title={admin.correo}
                        >
                          {admin.correo || "-"}
                        </TableCell>
                        <TableCell>{admin.telefono || "-"}</TableCell>
                        
                        {/* --- CAMBIO: Columnas eliminadas (Empresa, Tipo) --- */}
                        
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleEditAdmin(admin.rut_usuario)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() =>
                                handleDeleteAdmin(admin.rut_usuario)
                              }
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
              <div>
                Mostrando {" "}
                {totalItems === 0 ? 0 : startIndex + 1}-
                {Math.min(startIndex + PAGE_SIZE, totalItems)} de {totalItems} administradores
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1 || totalItems === 0}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  Anterior
                </Button>
                <span>
                  Página {currentPage} de {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages || totalItems === 0}
                  onClick={() =>
                    setPage((prev) => Math.min(totalPages, prev + 1))
                  }
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ListarAdministradores;