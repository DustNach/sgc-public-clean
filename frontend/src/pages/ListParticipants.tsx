// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useEffect, useRef, useCallback, ChangeEvent } from "react";

import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
// Importamos iconos
import { Upload, Eye, Pencil, Trash2, History } from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { apiRequest } from "@/lib/apiClient";

// --- Definición de Tipos ---

type Usuario = {
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
};

type Curso = {
  codigo_curso: string;
  nombre_curso: string;
  codigo_sence: string;
  fecha_inicio: string;
  fecha_termino: string;
};

type Empresa = {
  razon_social: string;
  rut_empresa: string;
};

type Inscripcion = {
  id_inscripcion: number;
  usuario: Usuario;
  curso: Curso;
  empresa: Empresa;
  diplomas: string | null;
  credencial: string | null;
};

type InscripcionApi = {
  rut_usuario: string;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  codigo_curso: number;
  nombre_curso: string;
  codigo_sence: number | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  rut_empresa: string;
  razon_social: string;
  diplomas: string | null;
  credencial: string | null;
};

type PaginatedInscripcionesResponse = {
  results?: InscripcionApi[];
  next?: string | null;
};

// --- COMPONENTES AUXILIARES ---

// Componente Celda de Acción (Maneja la lógica Subir vs Ver)
const ActionCell = ({
  participant,
  type,
  onFileSelected,
}: {
  participant: Inscripcion;
  type: "diplomas" | "credencial";
  onFileSelected: (id: number, type: "diplomas" | "credencial", file: File) => void;
}) => {
  const hasFile = participant[type] !== null;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadClick = () => inputRef.current?.click();

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelected(participant.id_inscripcion, type, file);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="flex items-center gap-1">
      <input type="file" ref={inputRef} className="hidden" onChange={handleFileChange} />
      {hasFile ? (
        <Button
          size="sm"
          className="bg-syc-blue-dark text-white hover:bg-[#023354] border-none transition-colors font-medium"
          onClick={() => { const url = participant[type]; if (url) window.open(url, "_blank"); }}
        >
          <Eye className="w-4 h-4 mr-1" />
          Ver
        </Button>
      ) : (
        <span className="text-xs text-muted-foreground italic">Sin archivo</span>
      )}
      <Button
        size="sm"
        variant="outline"
        className="h-7 w-7 p-1"
        onClick={handleUploadClick}
        title={hasFile ? "Reemplazar archivo" : "Subir archivo"}
      >
        <Upload className="w-3 h-3" />
      </Button>
    </div>
  );
};

const SmallUploadButton = ({
  participantId,
  type,
  onFileSelected,
}: {
  participantId: number;
  type: "diplomas" | "credencial";
  onFileSelected: (id: number, type: "diplomas" | "credencial", file: File) => void;
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(participantId, type, file);
    }
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        type="file"
        ref={inputRef}
        className="hidden"
        onChange={handleChange}
      />
      <Button
        size="sm"
        variant="outline"
        className="h-8 w-8 p-1"
        onClick={handleClick}
        title={
          type === "diplomas"
            ? "Subir/Actualizar diploma"
            : "Subir/Actualizar credencial"
        }
      >
        <Upload className="w-3 h-3" />
      </Button>
    </>
  );
};

// --- COMPONENTE PRINCIPAL ---

const PAGE_SIZE = 10;

const ListParticipants = () => {
  const [participants, setParticipants] = useState<Inscripcion[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<
    "rut" | "nombre" | "apellido" | "empresa" | "curso" | "codigo_curso"
  >("rut");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const navigate = useNavigate();

  const fetchParticipants = useCallback(async () => {
    setIsLoading(true);
    try {
      const allItems: InscripcionApi[] = [];

      let url: string | null = `/inscripciones/participantes/`;

      while (url) {
        const response = await apiRequest(url);

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para ver participantes. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al obtener participantes (código ${response.status}).`
            );
          }
          setParticipants([]);
          return;
        }

        const json = await response.json();

        if (Array.isArray(json)) {
          allItems.push(...json);
          break;
        }

        const paginated = json as PaginatedInscripcionesResponse;
        const pageResults = paginated.results || [];
        allItems.push(...pageResults);
        // Extraer solo el path del next URL si existe
        if (paginated.next) {
          const nextUrl = new URL(paginated.next);
          url = nextUrl.pathname + nextUrl.search;
        } else {
          url = null;
        }
      }

      const mapped: Inscripcion[] = allItems.map((item, index) => ({
        id_inscripcion: index + 1,
        usuario: {
          rut_usuario: item.rut_usuario,
          nombres: item.nombres,
          apellidos: item.apellidos,
          correo: item.correo || "",
          telefono: item.telefono || "",
        },
        curso: {
          codigo_curso: String(item.codigo_curso),
          nombre_curso: item.nombre_curso || "",
          codigo_sence:
            item.codigo_sence !== null && item.codigo_sence !== undefined
              ? String(item.codigo_sence)
              : "",
          fecha_inicio: item.fecha_inicio || "",
          fecha_termino: item.fecha_fin || "",
        },
        empresa: {
          razon_social: item.razon_social || "",
          rut_empresa: item.rut_empresa,
        },
        diplomas: item.diplomas,
        credencial: item.credencial,
      }));

      setParticipants(mapped);
    } catch (error) {
      console.error("Error al obtener participantes:", error);
      toast.error("Error de red al obtener los participantes.");
      setParticipants([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm]);

  const handleDelete = async (inscripcion: Inscripcion) => {
    const confirmed = window.confirm(
      "¿Estás seguro de que deseas eliminar esta inscripción de participante?"
    );
    if (!confirmed) return;

    const codigoCursoInt = parseInt(inscripcion.curso.codigo_curso, 10);
    if (Number.isNaN(codigoCursoInt)) {
      toast.error("El código de curso asociado a la inscripción no es válido.");
      return;
    }

    try {
      const endpoint = `/inscripciones/${encodeURIComponent(
        inscripcion.usuario.rut_usuario
      )}/${codigoCursoInt}/${encodeURIComponent(
        inscripcion.empresa.rut_empresa
      )}/`;

      const response = await apiRequest(endpoint, {
        method: "DELETE",
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error(
            "No autorizado para eliminar inscripciones. Inicie sesión nuevamente."
          );
        } else if (response.status === 404) {
          toast.error("La inscripción especificada ya no existe.");
        } else {
          toast.error(
            `Error al eliminar la inscripción (código ${response.status}).`
          );
        }
        return;
      }

      setParticipants((prev) =>
        prev.filter(
          (p) =>
            !(
              p.usuario.rut_usuario === inscripcion.usuario.rut_usuario &&
              p.curso.codigo_curso === inscripcion.curso.codigo_curso &&
              p.empresa.rut_empresa === inscripcion.empresa.rut_empresa
            )
        )
      );

      toast.success("Inscripción eliminada correctamente.");
    } catch (error) {
      console.error("Error al eliminar inscripción de participante:", error);
      toast.error("Error de red al eliminar la inscripción.");
    }
  };

  const handleUploadFile = async (
    id: number,
    type: "diplomas" | "credencial",
    file: File
  ) => {
    const inscripcion = participants.find((p) => p.id_inscripcion === id);
    if (!inscripcion) {
      toast.error("No se encontró la inscripción seleccionada.");
      return;
    }

    const codigoCursoInt = parseInt(inscripcion.curso.codigo_curso, 10);
    if (Number.isNaN(codigoCursoInt)) {
      toast.error("El código de curso asociado a la inscripción no es válido.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("file", file);

      const endpointSuffix = type === "diplomas" ? "diploma" : "credencial";
      const endpoint = `/inscripciones/${encodeURIComponent(
        inscripcion.usuario.rut_usuario
      )}/${codigoCursoInt}/${encodeURIComponent(
        inscripcion.empresa.rut_empresa
      )}/${endpointSuffix}/`;

      // PUT si ya existe archivo (reemplaza y borra el anterior), POST si es nuevo
      const method = inscripcion[type] ? "PUT" : "POST";

      const response = await apiRequest(endpoint, {
        method,
        body: formData,
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error(
            "No autorizado para subir documentos de participantes. Inicie sesión nuevamente."
          );
        } else if (response.status === 404) {
          toast.error("La inscripción especificada ya no existe.");
        } else if (response.status === 400) {
          toast.error(
            "Datos inválidos al subir el archivo. Revise el formato y tamaño."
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

      setParticipants((prev) =>
        prev.map((p) =>
          p.id_inscripcion === id ? { ...p, [type]: fileUrl } : p
        )
      );

      toast.success(`${file.name} subido correctamente.`);
    } catch (error) {
      console.error("Error al subir documento de inscripción:", error);
      toast.error(
        "Error de red al subir el archivo. Por favor, intente nuevamente."
      );
    }
  };

  const filteredParticipants = participants.filter(
    (p) =>
      p.usuario.nombres.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.usuario.apellidos.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.usuario.rut_usuario.includes(searchTerm) ||
      p.curso.nombre_curso.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.curso.codigo_curso.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.empresa.razon_social.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSortValue = (p: Inscripcion) => {
    if (sortKey === "rut") return p.usuario.rut_usuario.toLowerCase();
    if (sortKey === "nombre") return p.usuario.nombres.toLowerCase();
    if (sortKey === "apellido") return p.usuario.apellidos.toLowerCase();
    if (sortKey === "empresa") return p.empresa.razon_social.toLowerCase();
    if (sortKey === "curso") return p.curso.nombre_curso.toLowerCase();
    if (sortKey === "codigo_curso")
      return p.curso.codigo_curso.toLowerCase();
    return p.usuario.rut_usuario.toLowerCase();
  };

  const sortedParticipants = [...filteredParticipants].sort((a, b) => {
    const aVal = getSortValue(a) as string;
    const bVal = getSortValue(b) as string;

    if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const totalItems = sortedParticipants.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const currentPageParticipants = sortedParticipants.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handleSort = (
    key: "rut" | "nombre" | "apellido" | "empresa" | "curso" | "codigo_curso"
  ) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
    setPage(1);
  };

  const handleEdit = (rut_usuario: string) => {
    navigate(`/editar-participante/${rut_usuario}`);
  };

  const handleHistory = (rut_usuario: string) => {
    navigate(`/historial-participante/${rut_usuario}`);
  };

  return (
    // CAMBIO 1: Estructura flex vertical que ocupa al menos toda la altura de la pantalla
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      {/* CAMBIO 2: flex-grow para empujar el footer hacia abajo */}
      <div className="container mx-auto px-3 py-4 sm:p-4 flex-grow">
        <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none mb-8">
          {/* HEADER TABLA: Azul oscuro + Texto Amarillo */}
          <div className="flex flex-col space-y-1.5 bg-syc-blue-dark rounded-t-2xl p-4">
            <h2 className="text-xl font-bold text-accent">
              Listado de Participantes
            </h2>
          </div>
          
          <div className="p-4 sm:p-6">
            {isLoading && (
              <div className="mb-4 text-sm text-muted-foreground">
                Cargando participantes...
              </div>
            )}
            <div className="mb-4">
              <Label htmlFor="search">Buscar participantes</Label>
              <Input
                id="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por RUT, nombre, curso, código o empresa"
                className="w-full"
              />
            </div>

            <div className="overflow-x-auto">
              <div className="relative w-full overflow-auto">
                <table className="w-full min-w-[1100px] caption-bottom text-sm">
                  <thead className="[&_tr]:border-b">
                    <tr className="border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50 bg-muted">
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("rut")}
                        >
                          RUT
                          {sortKey === "rut" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("nombre")}
                        >
                          Nombre
                          {sortKey === "nombre" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("apellido")}
                        >
                          Apellido
                          {sortKey === "apellido" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("empresa")}
                        >
                          Empresa
                          {sortKey === "empresa" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("curso")}
                        >
                          Curso
                          {sortKey === "curso" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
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
                      <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        Diploma
                      </th>
                      <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        Credencial
                      </th>
                      <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr:last-child]:border-0">
                    {currentPageParticipants.map((participant, index) => (
                      <tr
                        key={participant.id_inscripcion}
                        className={`border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50 ${
                          index % 2 === 0 ? "bg-secondary/30" : ""
                        }`}
                      >
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          {participant.usuario.rut_usuario}
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          {participant.usuario.nombres}
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          {participant.usuario.apellidos}
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          {participant.empresa.razon_social}
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          {participant.curso.nombre_curso}
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          {participant.curso.codigo_curso}
                        </td>

                        {/* --- CELDAS DE DOCUMENTOS --- */}
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-[150px]">
                          <ActionCell
                            participant={participant}
                            type="diplomas"
                            onFileSelected={handleUploadFile}
                          />
                        </td>
                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0 min-w-[150px]">
                          <ActionCell
                            participant={participant}
                            type="credencial"
                            onFileSelected={handleUploadFile}
                          />
                        </td>

                        {/* ----------------------------------------------- */}

                        <td className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                          <div className="flex flex-wrap justify-center gap-2">
                            {/* --- BOTÓN DE HISTORIAL: Azul --- */}
                            <Button
                              className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 text-primary-foreground h-9 rounded-md px-3 bg-blue-600 hover:bg-blue-700"
                              onClick={() =>
                                handleHistory(participant.usuario.rut_usuario)
                              }
                              title="Ver Historial del Participante"
                            >
                              <History className="w-4 h-4" />
                            </Button>

                            {/* --- BOTÓN DE EDICIÓN: Azul Oscuro (bg) + Amarillo (icono) --- */}
                            <Button
                              className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 text-primary-foreground h-9 rounded-md px-3 bg-green-600 hover:bg-green-700"
                              onClick={() =>
                                handleEdit(participant.usuario.rut_usuario)
                              }
                              title="Editar Participante"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>

                            {/* --- BOTÓN DE ELIMINAR: Rojo --- */}
                            <Button
                              className="h-9 w-9 p-0 rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors"
                              title="Eliminar Participante"
                              onClick={() => handleDelete(participant)}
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
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mt-4 text-sm text-muted-foreground">
              <div>
                Mostrando {" "}
                {totalItems === 0 ? 0 : startIndex + 1}-
                {Math.min(startIndex + PAGE_SIZE, totalItems)} de {totalItems} participantes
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
                  disabled={currentPage === totalPages || totalItems === 0}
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
      <Footer />
    </div>
  );
};

export default ListParticipants;