// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useRef, useEffect, useCallback, ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer"; // <--- IMPORTACIÓN DEL FOOTER
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Upload, 
  Eye, 
  FileText, 
  ClipboardCheck,
  SquarePen,
  Trash2
} from "lucide-react";
import { API_BASE_URL } from "@/lib/apiConfig";
import { getAuthHeaders } from "@/lib/utils";
import { apiRequest } from "@/lib/apiClient";
import { getCourseTypeFromCodigo, getCourseTypeDisplay } from "@/utils/course";
import { CursoVersion, PaginatedCursoVersionResponse } from "@/types";

// --- Helper para determinar el tipo de curso ---
type CourseFilterType = "todos" | "sence" | "individual" | "empresa";

const PAGE_SIZE = 10;

// --- Componente de Botón de Archivo (Maneja la lógica de Input File) ---
const FileActionButton = ({
  fileUrl,
  label,
  onFileSelected,
}: {
  fileUrl: string | null;
  label: string; // 'Prop.' o 'Inf.'
  onFileSelected: (file: File) => void;
}) => {
  const hasFile = fileUrl !== null;
  const inputRef = useRef<HTMLInputElement>(null);

  // Manejador para "Ver/Descargar"
  const handleView = () => {
    if (fileUrl) {
      // Simulación de descarga/apertura
      console.log(`Descargando archivo desde: ${fileUrl}`);
      window.open(fileUrl, "_blank");
    }
  };

  // Manejador para abrir el explorador de archivos
  const handleUploadClick = () => {
    inputRef.current?.click();
  };

  // Manejador al seleccionar un archivo real
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    // Reset del input para permitir subir el mismo archivo si fuera necesario
    if (inputRef.current) inputRef.current.value = "";
  };

  if (!hasFile) {
    return (
      <>
        <input
          type="file"
          ref={inputRef}
          className="hidden"
          accept=".pdf,.doc,.docx,.xls,.xlsx"
          onChange={handleFileChange}
        />
        <Button
          size="sm"
          onClick={handleUploadClick}
          className="bg-accent text-syc-blue-dark hover:bg-yellow-500 border-none font-medium w-full justify-start"
        >
          <Upload className="w-4 h-4 mr-2" />
          Subir {label}
        </Button>
      </>
    );
  }

  return (
    <>
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept=".pdf,.doc,.docx,.xls,.xlsx"
        onChange={handleFileChange}
      />
      <Button
        size="sm"
        onClick={handleView}
        className="bg-syc-blue-dark text-white hover:bg-[#023354] border-none font-medium w-full justify-start"
      >
        <Eye className="w-4 h-4 mr-2" />
        Ver {label}
      </Button>
    </>
  );
};

// Botón pequeño para subir/actualizar solo la Propuesta desde la columna Acciones
const SmallPropuestaUploadButton = ({
  onFileSelected,
}: {
  onFileSelected: (file: File) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <>
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept=".pdf,.doc,.docx,.xls,.xlsx"
        onChange={handleChange}
      />
      <Button
        size="sm"
        variant="outline"
        className="h-8 w-8 p-1"
        onClick={handleClick}
        title="Subir/Actualizar Propuesta"
      >
        <Upload className="w-3 h-3" />
      </Button>
    </>
  );
};

// Botón pequeño para subir/actualizar solo el Informe de Cierre desde la columna Acciones
const SmallInformeUploadButton = ({
  onFileSelected,
}: {
  onFileSelected: (file: File) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <>
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        accept=".pdf,.doc,.docx,.xls,.xlsx"
        onChange={handleChange}
      />
      <Button
        size="sm"
        variant="outline"
        className="h-8 w-8 p-1"
        onClick={handleClick}
        title="Subir/Actualizar Informe de Cierre"
      >
        <Upload className="w-3 h-3" />
      </Button>
    </>
  );
};

// -----------------------------------------------------------

const ListarCursos = () => {
  const [versions, setVersions] = useState<CursoVersion[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<CourseFilterType>("todos");
  const [isLoading, setIsLoading] = useState(false);
  const [sortKey, setSortKey] = useState<
    "codigo_curso" | "tipo" | "nombre_curso" | "categoria_nombre"
  >("codigo_curso");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  const fetchVersions = useCallback(async () => {
    setIsLoading(true);
    try {
      const allItems: CursoVersion[] = [];
      let url: string | null = `/curso-versiones/`;

      while (url) {
        const response = await apiRequest(url);

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para ver las versiones de curso. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al obtener versiones de curso (código ${response.status}).`
            );
          }
          setVersions([]);
          return;
        }

        const json = await response.json();

        if (Array.isArray(json)) {
          allItems.push(...json);
          break;
        }

        const paginated = json as PaginatedCursoVersionResponse;
        const pageResults = paginated.results || [];
        allItems.push(...pageResults);
        // Extraer solo el path del next URL si existe
        if (paginated.next) {
          const nextUrl = new URL(paginated.next);
          // Remover /api/v1/ del pathname porque apiRequest lo agrega automáticamente
          const pathname = nextUrl.pathname.replace(/^\/api\/v1/, '');
          url = pathname + nextUrl.search;
        } else {
          url = null;
        }
      }

      setVersions(allItems);
    } catch (error) {
      console.error("Error al obtener versiones de curso:", error);
      toast.error("Error de red al obtener las versiones de curso.");
      setVersions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  // --- Filtro combinado ---
  const filteredVersions = versions
    .filter((v) => {
      if (filterType === "todos") return true;
      const courseType = getCourseTypeFromCodigo(v.codigo_curso);
      if (filterType === "sence") return courseType === "sence";
      if (filterType === "individual") return courseType === "individual";
      if (filterType === "empresa") return courseType === "no_sence_empresa";
      return false;
    })
    .filter(
      (v) =>
        v.nombre_curso.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.codigo_curso.toString().includes(searchTerm) ||
        v.codigo_sence.toString().includes(searchTerm) ||
        v.categoria_nombre.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const getSortValue = (v: CursoVersion) => {
    if (sortKey === "codigo_curso") return v.codigo_curso;
    if (sortKey === "nombre_curso") return v.nombre_curso.toLowerCase();
    if (sortKey === "categoria_nombre")
      return v.categoria_nombre.toLowerCase();
    if (sortKey === "tipo")
      return getCourseTypeDisplay(
        getCourseTypeFromCodigo(v.codigo_curso)
      ).toLowerCase();
    return v.codigo_curso;
  };

  const sortedVersions = [...filteredVersions].sort((a, b) => {
    const aVal = getSortValue(a) as string | number;
    const bVal = getSortValue(b) as string | number;

    if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const totalItems = sortedVersions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const currentPageVersions = sortedVersions.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  useEffect(() => {
    setPage(1);
  }, [searchTerm, filterType]);

  const handleSort = (
    key: "codigo_curso" | "tipo" | "nombre_curso" | "categoria_nombre"
  ) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
    setPage(1);
  };

  // --- MANEJADORES ---
  const handleEdit = (codigo_curso: number) => {
    navigate(`/registrar-cursos/${codigo_curso}`);
  };

  const handleDelete = async (codigo_curso: number) => {
    try {
      const response = await apiRequest(
        `/curso-versiones/${codigo_curso}/`,
        {
          method: "DELETE",
        }
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para eliminar esta versión de curso.");
        } else if (response.status === 404) {
          toast.error("La versión de curso ya no existe.");
        } else {
          toast.error(
            `Error al eliminar versión de curso (código ${response.status}).`
          );
        }
        return;
      }

      setVersions((prev) =>
        prev.filter((v) => v.codigo_curso !== codigo_curso)
      );
      toast.success(`Versión de curso ${codigo_curso} eliminada.`);
    } catch (error) {
      console.error("Error al eliminar versión de curso:", error);
      toast.error("Error de red al intentar eliminar la versión de curso.");
    }
  };

  // --- SUBIDA REAL DE ARCHIVOS (Propuesta / Informe Cierre) ---
  const handleUploadFile = async (
    codigo_curso: number,
    field: "propuesta_curso" | "informe_cierre",
    file: File
  ) => {
    try {
      const formData = new FormData();
      formData.append("file", file);

      const endpoint =
        field === "propuesta_curso"
          ? `/curso-versiones/${codigo_curso}/propuesta/`
          : `/curso-versiones/${codigo_curso}/informe-cierre/`;

      const response = await apiRequest(endpoint, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error(
            "No tiene permisos para subir documentos de curso. Inicie sesión nuevamente."
          );
        } else if (response.status === 404) {
          toast.error("La versión de curso especificada no existe.");
        } else if (response.status === 400) {
          toast.error(
            "Datos inválidos al subir el archivo. Verifique el formato y tamaño."
          );
        } else {
          toast.error(
            `Error al subir el archivo (código ${response.status}).`
          );
        }
        return;
      }

      const json: { file_url?: string | null } = await response.json();
      const fileUrl = json.file_url ?? null;

      setVersions((prev) =>
        prev.map((v) =>
          v.codigo_curso === codigo_curso ? { ...v, [field]: fileUrl } : v
        )
      );

      toast.success(`${file.name} subido correctamente.`);
    } catch (error) {
      console.error("Error al subir archivo de curso:", error);
      toast.error(
        "Error de red al subir el archivo. Por favor, intente nuevamente."
      );
    }
  };

  // --- Ver propuesta con verificación de existencia del archivo ---
  const handleViewPropuesta = async (version: CursoVersion) => {
    if (!version.propuesta_curso) return;

    try {
      const response = await fetch(version.propuesta_curso, { method: "HEAD" });

      if (response.ok) {
        window.open(version.propuesta_curso, "_blank");
        return;
      }

      toast.error(
        "La propuesta de este curso ya no existe en el servidor. Use el botón de subir en la columna Acciones para cargarla nuevamente."
      );

      // Marcamos en el estado que ya no hay propuesta para esta versión
      setVersions((prev) =>
        prev.map((v) =>
          v.codigo_curso === version.codigo_curso
            ? { ...v, propuesta_curso: null }
            : v
        )
      );
    } catch (error) {
      console.error("Error al intentar abrir la propuesta:", error);
      toast.error(
        "No se pudo abrir la propuesta de este curso. Intente nuevamente o cargue un nuevo archivo desde Acciones."
      );
    }
  };

  // --- Ver informe de cierre con verificación de existencia del archivo ---
  const handleViewInforme = async (version: CursoVersion) => {
    if (!version.informe_cierre) return;

    try {
      const response = await fetch(version.informe_cierre, { method: "HEAD" });

      if (response.ok) {
        window.open(version.informe_cierre, "_blank");
        return;
      }

      toast.error(
        "El informe de cierre de este curso ya no existe en el servidor. Use el botón de subir en la columna Acciones para cargarlo nuevamente."
      );

      setVersions((prev) =>
        prev.map((v) =>
          v.codigo_curso === version.codigo_curso
            ? { ...v, informe_cierre: null }
            : v
        )
      );
    } catch (error) {
      console.error("Error al intentar abrir el informe de cierre:", error);
      toast.error(
        "No se pudo abrir el informe de cierre de este curso. Intente nuevamente o cargue un nuevo archivo desde Acciones."
      );
    }
  };

  return (
    // Se agrega min-h-screen y flex-col para que el footer quede siempre abajo
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      {/* flex-grow permite que el contenido ocupe el espacio disponible empujando el footer */}
      <div className="container mx-auto px-3 py-4 sm:p-4 flex-grow">
        <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none mb-8">
          <div className="flex flex-col space-y-1.5 bg-syc-blue-dark rounded-t-2xl p-4">
            <h2 className="text-xl font-bold text-accent">
              Listado de Versiones de Cursos
            </h2>
          </div>
          <div className="p-4 sm:p-6">
            {isLoading && (
              <div className="mb-4 text-sm text-muted-foreground">
                Cargando versiones de curso...
              </div>
            )}
            {/* --- FILTROS --- */}
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              <div className="flex-grow">
                <Label htmlFor="search">Buscar Versión</Label>
                <Input
                  id="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por Cód. Curso, Cód. Sence, nombre..."
                  className="w-full"
                />
              </div>
              <div className="w-full md:w-1/4">
                <Label htmlFor="filterType">Filtrar por Tipo</Label>
                <Select
                  value={filterType}
                  onValueChange={(value) =>
                    setFilterType(value as CourseFilterType)
                  }
                >
                  <SelectTrigger id="filterType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los Tipos</SelectItem>
                    <SelectItem value="sence">SENCE</SelectItem>
                    <SelectItem value="individual">Individual</SelectItem>
                    <SelectItem value="empresa">Empresa (Sin SENCE)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="relative w-full overflow-auto">
                <table className="w-full min-w-[1000px] caption-bottom text-sm">
                  <thead className="[&_tr]:border-b">
                    <tr className="border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50 bg-muted">
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("codigo_curso")}
                        >
                          Código Curso
                          {sortKey === "codigo_curso" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("tipo")}
                        >
                          Tipo
                          {sortKey === "tipo" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground w-[250px]">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("nombre_curso")}
                        >
                          Nombre del Curso
                          {sortKey === "nombre_curso" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("categoria_nombre")}
                        >
                          Categoría
                          {sortKey === "categoria_nombre" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      {/* --- COLUMNAS DE ARCHIVOS --- */}
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground min-w-[140px]">
                        Propuesta (Curso)
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground min-w-[140px]">
                        Inf. Cierre (Versión)
                      </th>
                      <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr:last-child]:border-0">
                    {currentPageVersions.map((version, index) => (
                      <tr
                        key={version.codigo_curso}
                        className={`border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50 ${
                          index % 2 === 0 ? "bg-secondary/30" : ""
                        }`}
                      >
                        <td className="p-4 align-middle font-semibold">
                          {version.codigo_curso}
                        </td>
                        <td className="p-4 align-middle">
                          {getCourseTypeDisplay(
                            getCourseTypeFromCodigo(version.codigo_curso)
                          )}
                        </td>
                        <td className="p-4 align-middle">
                          {version.nombre_curso}
                        </td>
                        <td className="p-4 align-middle">
                          {version.categoria_nombre}
                        </td>
                        
                        {/* --- COLUMNA PROPUESTA (Tabla 'curso') --- */}
                        <td className="p-4 align-middle">
                          {version.propuesta_curso ? (
                            <Button
                              size="sm"
                              onClick={() => handleViewPropuesta(version)}
                              className="bg-syc-blue-dark text-white hover:bg-[#023354] border-none font-medium w-full justify-start"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Ver Prop.
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">
                              Sin archivo
                            </span>
                          )}
                        </td>

                        {/* --- COLUMNA INFORME CIERRE (Tabla 'version_curso') --- */}
                        <td className="p-4 align-middle">
                          {version.informe_cierre ? (
                            <Button
                              size="sm"
                              onClick={() => handleViewInforme(version)}
                              className="bg-syc-blue-dark text-white hover:bg-[#023354] border-none font-medium w-full justify-start"
                            >
                              <Eye className="w-4 h-4 mr-2" />
                              Ver Inf.
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">
                              Sin archivo
                            </span>
                          )}
                        </td>

                        {/* --- COLUMNA ACCIONES --- */}
                        <td className="p-4 align-middle">
                          <div className="flex flex-wrap gap-2 justify-center">
                            {/* Botón pequeño para subir/actualizar propuesta */}
                            <SmallPropuestaUploadButton
                              onFileSelected={(file) =>
                                handleUploadFile(
                                  version.codigo_curso,
                                  "propuesta_curso",
                                  file
                                )
                              }
                            />

                            {/* Botón pequeño para subir/actualizar informe de cierre */}
                            <SmallInformeUploadButton
                              onFileSelected={(file) =>
                                handleUploadFile(
                                  version.codigo_curso,
                                  "informe_cierre",
                                  file
                                )
                              }
                            />

                            <Button
                              className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 text-primary-foreground h-9 rounded-md px-3 bg-green-600 hover:bg-green-700"
                              onClick={() => handleEdit(version.codigo_curso)}
                              title="Editar Curso"
                            >
                              <SquarePen className="w-4 h-4" />
                            </Button>

                            <Button
                              className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-destructive text-destructive-foreground hover:bg-destructive/90 h-9 rounded-md px-3"
                              onClick={() => handleDelete(version.codigo_curso)}
                              title="Eliminar Curso"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mt-4 text-sm text-muted-foreground">
                <div>
                  Mostrando
                  {" "}
                  {totalItems === 0 ? 0 : startIndex + 1}
                  {"-"}
                  {Math.min(startIndex + PAGE_SIZE, totalItems)} de {totalItems} cursos
                </div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1 || totalItems === 0}
                    onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                    className="w-full sm:w-auto"
                  >
                    Anterior
                  </Button>
                  <span className="text-center">
                    Página {currentPage} de {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={
                      currentPage === totalPages || totalItems === 0
                    }
                    onClick={() =>
                      setPage((prev) => Math.min(totalPages, prev + 1))
                    }
                    className="w-full sm:w-auto"
                  >
                    Siguiente
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* AGREGADO EL COMPONENTE FOOTER */}
      <Footer />
    </div>
  );
};

export default ListarCursos;