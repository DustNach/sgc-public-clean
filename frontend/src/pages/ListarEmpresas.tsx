// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
// ListarEmpresas.tsx (Corregido)
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { getAuthHeaders } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Edit, Trash2, FileText, Printer, Download } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useState, useEffect, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/apiConfig";
import { apiRequest } from "@/lib/apiClient";
import { Usuario, Empresa, tipoUsuarioMap } from "@/types";

// --- Tipos de datos ---
const PAGE_SIZE = 10;

const ListarEmpresas = () => {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [searchTermUsuario, setSearchTermUsuario] = useState("");
  const [searchTermEmpresa, setSearchTermEmpresa] = useState("");
  const [empresaClienteFilter, setEmpresaClienteFilter] = useState("");
  const [tipoUsuarioFilter, setTipoUsuarioFilter] = useState<number | "todos">("todos");

  const [usuarioSortKey, setUsuarioSortKey] = useState<
    "rut_usuario" | "nombre" | "correo" | "tipo"
  >("rut_usuario");
  const [usuarioSortDirection, setUsuarioSortDirection] = useState<
    "asc" | "desc"
  >("asc");
  const [usuarioPage, setUsuarioPage] = useState(1);

  const [empresaSortKey, setEmpresaSortKey] = useState<
    "rut_empresa" | "razon_social" | "representante"
  >("rut_empresa");
  const [empresaSortDirection, setEmpresaSortDirection] = useState<
    "asc" | "desc"
  >("asc");
  const [empresaPage, setEmpresaPage] = useState(1);

  const navigate = useNavigate();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [usuariosResponse, empresasResponse] = await Promise.all([
        apiRequest("/usuarios/"),
        apiRequest("/empresas/"),
      ]);

      if (!usuariosResponse.ok || !empresasResponse.ok) {
        const usuariosStatus = usuariosResponse.status;
        const empresasStatus = empresasResponse.status;

        if (
          usuariosStatus === 401 ||
          usuariosStatus === 403 ||
          empresasStatus === 401 ||
          empresasStatus === 403
        ) {
          toast.error(
            "No autorizado para ver usuarios y empresas. Inicie sesión nuevamente."
          );
        } else {
          toast.error(
            `Error al obtener usuarios/empresas (usuarios: ${usuariosStatus}, empresas: ${empresasStatus}).`
          );
        }

        setUsuarios([]);
        setEmpresas([]);
        return;
      }

      const usuariosJson = await usuariosResponse.json();
      const empresasJson = await empresasResponse.json();

      console.log("🔍 DEBUG - usuariosJson:", usuariosJson);
      console.log("🔍 DEBUG - empresasJson:", empresasJson);

      const usuariosData: Usuario[] = Array.isArray(usuariosJson)
        ? usuariosJson
        : (usuariosJson as { results?: Usuario[] }).results || [];

      const empresasData: Empresa[] = Array.isArray(empresasJson)
        ? empresasJson
        : (empresasJson as { results?: Empresa[] }).results || [];

      console.log("🔍 DEBUG - usuariosData:", usuariosData);
      console.log("🔍 DEBUG - empresasData:", empresasData);

      setUsuarios(usuariosData);
      setEmpresas(empresasData);
    } catch (error) {
      console.error("Error al obtener usuarios/empresas:", error);
      toast.error("Error de red al obtener usuarios y empresas.");
      setUsuarios([]);
      setEmpresas([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // --- Lógica de Handlers (CORREGIDA) ---
  const handleEditEmpresa = (rut_empresa: string) => {
    // Correcto: Navega para editar la empresa
    console.log("Editando Empresa:", rut_empresa);
    navigate(`/registrar-empresa/${rut_empresa}`);
  };

  const handleDeleteEmpresa = async (rut_empresa: string) => {
    console.log("Eliminando Empresa:", rut_empresa);
    try {
      const response = await apiRequest(
        `/empresas/${encodeURIComponent(rut_empresa)}/`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para eliminar esta empresa.");
        } else if (response.status === 404) {
          toast.error("La empresa ya no existe.");
        } else {
          toast.error(
            `Error al eliminar empresa (código ${response.status}).`
          );
        }
        return;
      }

      setEmpresas((prev) => prev.filter((e) => e.rut_empresa !== rut_empresa));
      toast.success("Empresa eliminada correctamente.");
    } catch (error) {
      console.error("Error al eliminar empresa:", error);
      toast.error("Error de red al intentar eliminar la empresa.");
    }
  };

  const handleEditUsuario = (usuario: Usuario) => {
    // CORREGIDO: Siempre navega a la ruta de edición de usuario.
    console.log("Editando Usuario:", usuario.rut_usuario);
    navigate(`/editar-usuario/${usuario.rut_usuario}`);
  };

  const handleDeleteUsuario = async (rut_usuario: string) => {
    console.log("Eliminando Usuario:", rut_usuario);
    try {
      const response = await apiRequest(
        `/usuarios/${encodeURIComponent(rut_usuario)}/`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para eliminar este usuario.");
        } else if (response.status === 404) {
          toast.error("El usuario ya no existe.");
        } else {
          toast.error(
            `Error al eliminar usuario (código ${response.status}).`
          );
        }
        return;
      }

      setUsuarios((prev) => prev.filter((u) => u.rut_usuario !== rut_usuario));
      toast.success("Usuario eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar usuario:", error);
      toast.error("Error de red al intentar eliminar el usuario.");
    }
  };

  // --- **** LÓGICA DE FILTRADO CORREGIDA **** ---
  const filteredUsuarios = usuarios.filter((usuario) => {
    // Filtro por tipo de usuario
    if (tipoUsuarioFilter !== "todos" && usuario.id_tipo_usuario !== tipoUsuarioFilter) {
      return false;
    }

    const search = searchTermUsuario.toLowerCase();
    const nombreCompleto =
      `${usuario.nombres} ${usuario.apellidos}`.toLowerCase();

    return (
      usuario.rut_usuario.toLowerCase().includes(search) ||
      nombreCompleto.includes(search) ||
      (usuario.correo && usuario.correo.toLowerCase().includes(search))
    );
  });

  const filteredEmpresas = empresas.filter((empresa) => {
    const search = searchTermEmpresa.toLowerCase();
    const cliente = (empresa as any).cliente_nombre
      ? String((empresa as any).cliente_nombre).toLowerCase()
      : "";

    if (empresaClienteFilter) {
      const nombreCliente = (empresa as any).cliente_nombre || "";
      if (nombreCliente !== empresaClienteFilter) {
        return false;
      }
    }

    return (
      empresa.rut_empresa.toLowerCase().includes(search) ||
      empresa.razon_social.toLowerCase().includes(search) ||
      cliente.includes(search)
    );
  });
  // --- **** FIN DE LA SECCIÓN CRÍTICA **** ---

  const getUsuarioSortValue = (usuario: Usuario) => {
    if (usuarioSortKey === "rut_usuario")
      return usuario.rut_usuario.toLowerCase();
    if (usuarioSortKey === "nombre")
      return `${usuario.nombres} ${usuario.apellidos}`.toLowerCase();
    if (usuarioSortKey === "correo")
      return (usuario.correo || "").toLowerCase();
    if (usuarioSortKey === "tipo")
      return tipoUsuarioMap[usuario.id_tipo_usuario] || "";
    return usuario.rut_usuario.toLowerCase();
  };

  const sortedUsuarios = [...filteredUsuarios].sort((a, b) => {
    const aVal = getUsuarioSortValue(a) as string;
    const bVal = getUsuarioSortValue(b) as string;

    if (aVal < bVal) return usuarioSortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return usuarioSortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const usuarioTotalItems = sortedUsuarios.length;
  const usuarioTotalPages = Math.max(1, Math.ceil(usuarioTotalItems / PAGE_SIZE));
  const usuarioCurrentPage = Math.min(usuarioPage, usuarioTotalPages);
  const usuarioStartIndex = (usuarioCurrentPage - 1) * PAGE_SIZE;
  const currentPageUsuarios = sortedUsuarios.slice(
    usuarioStartIndex,
    usuarioStartIndex + PAGE_SIZE
  );

  const representanteNombrePorRut: Record<string, string> = {};
  usuarios.forEach((u) => {
    representanteNombrePorRut[u.rut_usuario] = `${u.nombres} ${u.apellidos}`.toLowerCase();
  });

  const getEmpresaSortValue = (empresa: Empresa) => {
    if (empresaSortKey === "rut_empresa")
      return empresa.rut_empresa.toLowerCase();
    if (empresaSortKey === "razon_social")
      return empresa.razon_social.toLowerCase();
    if (empresaSortKey === "representante") {
      const key = empresa.rut_usuario_representante || "";
      return representanteNombrePorRut[key] || "";
    }
    return empresa.rut_empresa.toLowerCase();
  };

  const sortedEmpresas = [...filteredEmpresas].sort((a, b) => {
    const aVal = getEmpresaSortValue(a) as string;
    const bVal = getEmpresaSortValue(b) as string;

    if (aVal < bVal) return empresaSortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return empresaSortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const empresaTotalItems = sortedEmpresas.length;
  const empresaTotalPages = Math.max(1, Math.ceil(empresaTotalItems / PAGE_SIZE));
  const empresaCurrentPage = Math.min(empresaPage, empresaTotalPages);
  const empresaStartIndex = (empresaCurrentPage - 1) * PAGE_SIZE;
  const currentPageEmpresas = sortedEmpresas.slice(
    empresaStartIndex,
    empresaStartIndex + PAGE_SIZE
  );

  useEffect(() => {
    setUsuarioPage(1);
  }, [searchTermUsuario]);

  useEffect(() => {
    setEmpresaPage(1);
  }, [searchTermEmpresa, empresaClienteFilter]);

  const handleSortUsuario = (
    key: "rut_usuario" | "nombre" | "correo" | "tipo"
  ) => {
    if (usuarioSortKey === key) {
      setUsuarioSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setUsuarioSortKey(key);
      setUsuarioSortDirection('asc');
    }
    setUsuarioPage(1);
  };

  const handleSortEmpresa = (key) => {
    if (empresaSortKey === key) {
      setEmpresaSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setEmpresaSortKey(key);
      setEmpresaSortDirection('asc');
    }
    setEmpresaPage(1);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-3 py-12">
        {isLoading && (
          <div className="mb-4 text-sm text-muted-foreground">
            Cargando usuarios y empresas...
          </div>
        )}
        <Tabs defaultValue="encargado" className="w-full">

          {/* --- Pestaña Encargado (Usuarios) --- */}
          <TabsContent value="encargado">
            <div className="border bg-card rounded-2xl shadow-lg border-none">
              <div className="flex flex-col space-y-1.5 bg-syc-blue-dark rounded-t-2xl p-4">
                <h2 className="text-xl font-bold text-accent">
                  Control de Representantes (Usuarios)
                </h2>
                <p className="text-sm text-accent/80">
                  Representantes de empresas y administradores
                </p>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <TabsList className="flex">
                    <TabsTrigger value="encargado">
                      Representantes (Usuarios)
                    </TabsTrigger>
                    <TabsTrigger value="empresas">Empresas</TabsTrigger>
                  </TabsList>
                </div>
                {/* --- Buscador --- */}
                <div className="mb-4">
                  <Label htmlFor="searchUsuario">
                    Buscar Encargado (RUT, Nombre, Correo)
                  </Label>
                  <Input
                    id="searchUsuario"
                    value={searchTermUsuario}
                    onChange={(e) => setSearchTermUsuario(e.target.value)}
                    placeholder="Ingrese RUT, nombre, apellido o correo..."
                  />
                </div>

                {/* Filtro por tipo de usuario */}
                <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Filtrar por tipo:</span>
                  <select
                    className="border rounded-md px-2 py-1 text-sm bg-background"
                    value={String(tipoUsuarioFilter)}
                    onChange={(e) => setTipoUsuarioFilter(e.target.value === "todos" ? "todos" : Number(e.target.value))}
                  >
                    <option value="todos">Todos los usuarios</option>
                    <option value="1">Administradores</option>
                    <option value="2">Clientes / Empresas</option>
                    <option value="3">Participantes</option>
                  </select>
                </div>

                {filteredUsuarios.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <p className="text-lg mb-2">No se encontraron usuarios</p>
                    {searchTermUsuario && (
                      <p className="text-sm">
                        Intenta con otro término de búsqueda o{" "}
                        <Button
                          variant="link"
                          onClick={() => {
                            setSearchTermUsuario("");
                            setTipoUsuarioFilter("todos");
                          }}
                          className="p-0 h-auto"
                        >
                          limpiar filtros
                        </Button>
                      </p>
                    )}
                  </div>
                )}

                {/* ... */}
              </div>
            </div>
          </TabsContent>

          {/* --- Pestaña Empresas --- */}
          <TabsContent value="empresas">
            <div className="border bg-card rounded-2xl shadow-lg border-none">
              <div className="flex flex-col space-y-1.5 bg-syc-blue-dark rounded-t-2xl p-4">
                <h2 className="text-xl font-bold text-accent">
                  Control de Empresas
                </h2>
                <p className="text-sm text-accent/80">
                  Listado de empresas registradas y sus representantes
                </p>
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <TabsList className="flex">
                    <TabsTrigger value="encargado">
                      Representantes (Usuarios)
                    </TabsTrigger>
                    <TabsTrigger value="empresas">Empresas</TabsTrigger>
                  </TabsList>
                </div>
                <div className="mb-4">
                  <Label htmlFor="searchEmpresa">
                    Buscar Empresa (RUT, Razón Social)
                  </Label>
                  <Input
                    id="searchEmpresa"
                    value={searchTermEmpresa}
                    onChange={(e) => setSearchTermEmpresa(e.target.value)}
                    placeholder="Ingrese RUT o razón social..."
                  />
                </div>

                {/* Filtro por cliente global */}
                <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Filtrar por cliente:</span>
                  <select
                    className="border rounded-md px-2 py-1 text-sm bg-background"
                    value={empresaClienteFilter}
                    onChange={(e) => setEmpresaClienteFilter(e.target.value)}
                  >
                    <option value="">Todos</option>
                    {Array.from(
                      new Set(
                        empresas
                          .map((e) => (e as any).cliente_nombre as string | null)
                          .filter((name): name is string => Boolean(name))
                      )
                    )
                      .sort()
                      .map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted">
                        <TableHead>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1"
                            onClick={() => handleSortEmpresa('rut_empresa')}
                          >
                            RUT Empresa
                            {empresaSortKey === 'rut_empresa' && (
                              <span>
                                {empresaSortDirection === 'asc' ? '↑' : '↓'}
                              </span>
                            )}
                          </button>
                        </TableHead>
                        <TableHead>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1"
                            onClick={() => handleSortEmpresa('razon_social')}
                          >
                            Razón Social
                            {empresaSortKey === 'razon_social' && (
                              <span>
                                {empresaSortDirection === 'asc' ? '↑' : '↓'}
                              </span>
                            )}
                          </button>
                        </TableHead>
                        <TableHead>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1"
                            onClick={() => handleSortEmpresa('representante')}
                          >
                            Representante Asignado
                            {empresaSortKey === 'representante' && (
                              <span>
                                {empresaSortDirection === 'asc' ? '↑' : '↓'}
                              </span>
                            )}
                          </button>
                        </TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentPageEmpresas.map((empresa, index) => {
                        const representante = usuarios.find(
                          (u) =>
                            u.rut_usuario === empresa.rut_usuario_representante
                        );
                        const nombreRepresentante = representante
                          ? `${representante.nombres} ${representante.apellidos}`
                          : 'No asignado';

                        return (
                          <TableRow
                            key={empresa.rut_empresa}
                            className={index % 2 === 0 ? 'bg-secondary/30' : ''}
                          >
                            <TableCell className="font-mono">
                              {empresa.rut_empresa}
                            </TableCell>
                            <TableCell className="font-medium">
                              {empresa.razon_social}
                            </TableCell>
                            <TableCell>{nombreRepresentante}</TableCell>
                            <TableCell>
                              {(empresa as any).cliente_nombre || '-'}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700"
                                  onClick={() =>
                                    handleEditEmpresa(empresa.rut_empresa)
                                  }
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() =>
                                    handleDeleteEmpresa(empresa.rut_empresa)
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
                    Mostrando{' '}
                    {empresaTotalItems === 0 ? 0 : empresaStartIndex + 1}-
                    {Math.min(empresaStartIndex + PAGE_SIZE, empresaTotalItems)}{' '}
                    de {empresaTotalItems} empresas
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={
                        empresaCurrentPage === 1 || empresaTotalItems === 0
                      }
                      onClick={() =>
                        setEmpresaPage((prev) => Math.max(1, prev - 1))
                      }
                    >
                      Anterior
                    </Button>
                    <span>
                      Página {empresaCurrentPage} de {empresaTotalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={
                        empresaCurrentPage === empresaTotalPages ||
                        empresaTotalItems === 0
                      }
                      onClick={() =>
                        setEmpresaPage((prev) =>
                          Math.min(empresaTotalPages, prev + 1)
                        )
                      }
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default ListarEmpresas;