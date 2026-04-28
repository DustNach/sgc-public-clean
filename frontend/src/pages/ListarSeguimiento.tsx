// author: Javier Ignacio Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useMemo, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { useNavigate } from "react-router-dom";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
// Importamos iconos para el Badge visual
import { FileText, Receipt, Download, BarChart3, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/apiClient";
import { CourseStatus, PaymentStatus } from "@/utils/course";
import { CourseRegistration, TabValue } from "@/types";

// --- CAMBIO: Definición alineada con BD (incluye tipo_documento_bf) ---
const PAGE_SIZE = 10;

const ListarSeguimiento = () => {
  const [courses, setCourses] = useState<CourseRegistration[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<TabValue>("conSence");
  const [isLoading, setIsLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<
    | "curso"
    | "nombre_razon"
    | "codigo_curso"
    | "fecha_inicio"
    | "fecha_fin"
    | "num_participantes"
  >("curso");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const navigate = useNavigate();

  const fetchRegistros = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await apiRequest("/registros/");

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error(
            "No autorizado para ver registros. Inicie sesión nuevamente."
          );
        } else {
          toast.error(
            `Error al obtener registros de cursos (código ${response.status}).`
          );
        }
        setCourses([]);
        return;
      }

      const json = await response.json();
      const rawData: any[] = Array.isArray(json)
        ? json
        : (json as { results?: any[] }).results || [];

      const data: CourseRegistration[] = rawData.map((r) => ({
        id_registro: r.id_registro,
        razon_social: r.razon_social,
        rut_empresa: r.rut_empresa,
        nombre_curso: r.nombre_curso,
        modalidad: r.modalidad,
        codigo_sence: r.codigo_sence ? String(r.codigo_sence) : "",
        codigo_curso: r.codigo_curso ? String(r.codigo_curso) : "",
        fecha_propuesta: r.fecha_propuesta ?? "",
        fecha_inicio: r.fecha_inicio,
        fecha_fin: r.fecha_fin,
        num_participantes: r.num_participantes ?? 0,
        num_participantes_asist: r.num_participantes_asist ?? 0,
        part_notas_pend: r.part_notas_pend ?? 0,
        djp: r.djp,
        faltantes_djp: r.faltantes_djp ?? 0,
        valor_participante: r.valor_participante ?? 0,
        orden_compra: r.orden_compra ?? "",
        numero_factura: r.numero_factura ?? "",
        facturacion_otic: r.facturacion_otic ?? 0,
        facturacion_costo_empresa: r.facturacion_costo_empresa ?? 0,
        estado_curso: r.estado_curso,
        estado_pago: r.estado_pago,
        observacion: r.observacion ?? "",
        es_individual: !!r.es_individual,
        tipo_documento_bf:
          r.tipo_documento_bf || (r.es_individual ? "Boleta" : "Factura"),
      }));

      setCourses(data);
    } catch (error) {
      console.error("Error al obtener registros de cursos:", error);
      toast.error("Error de red al obtener los registros de cursos.");
      setCourses([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegistros();
  }, [fetchRegistros]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, activeTab]);

  const filteredCourses = useMemo(() => {
    const tabFiltered = courses.filter((course) => {
      switch (activeTab) {
        case "conSence":
          return course.codigo_sence.length > 0 && !course.es_individual;
        case "sinSence":
          return course.codigo_sence.length === 0 && !course.es_individual;
        case "individual":
          return course.es_individual;
        default:
          return true;
      }
    });

    if (!searchTerm) {
      return tabFiltered;
    }
    return tabFiltered.filter(
      (course) =>
        course.nombre_curso.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.razon_social.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [courses, activeTab, searchTerm]);

  const getSortValue = (course: CourseRegistration) => {
    if (sortKey === "curso") return course.nombre_curso.toLowerCase();
    if (sortKey === "nombre_razon")
      return course.razon_social.toLowerCase();
    if (sortKey === "codigo_curso") return course.codigo_curso.toLowerCase();
    if (sortKey === "fecha_inicio") return course.fecha_inicio;
    if (sortKey === "fecha_fin") return course.fecha_fin;
    if (sortKey === "num_participantes") return course.num_participantes;
    return course.nombre_curso.toLowerCase();
  };

  const sortedCourses = [...filteredCourses].sort((a, b) => {
    const aVal = getSortValue(a) as string | number;
    const bVal = getSortValue(b) as string | number;

    if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
    if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
    return 0;
  });

  const totalItems = sortedCourses.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const currentPageCourses = sortedCourses.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handleSort = (
    key:
      | "curso"
      | "nombre_razon"
      | "codigo_curso"
      | "fecha_inicio"
      | "fecha_fin"
      | "num_participantes"
  ) => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
    setPage(1);
  };

  const handleEdit = (courseId: number) => {
    navigate(`/seguimiento-cursos/${courseId}`);
  };

  const handleCreate = () => {
    navigate("/seguimiento-cursos");
  };

  const handleDelete = async (courseId: number) => {
    console.log("Eliminando registro:", courseId);
    try {
      const response = await apiRequest(`/registros/${courseId}/`, {
        method: "DELETE",
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("No tiene permisos para eliminar este registro.");
        } else if (response.status === 404) {
          toast.error("El registro ya no existe.");
        } else {
          toast.error(
            `Error al eliminar registro (código ${response.status}).`
          );
        }
        return;
      }

      setCourses((prev) => prev.filter((c) => c.id_registro !== courseId));
      toast.success("Registro eliminado correctamente.");
    } catch (error) {
      console.error("Error al eliminar registro:", error);
      toast.error("Error de red al eliminar el registro.");
    }
  };

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    try {
      // Construir URL con filtros actuales
      const params = new URLSearchParams();
      params.append('formato', format);
      
      if (activeTab !== 'conSence') {
        params.append('tipo', activeTab);
      }
      
      const url = `/registros/export/?${params.toString()}`;
      
      toast.info(`Exportando datos en formato ${format.toUpperCase()}...`);
      
      const response = await apiRequest(url);
      
      if (!response.ok) {
        toast.error(`Error al exportar datos (código ${response.status})`);
        return;
      }
      
      // Descargar archivo
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `registros_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
      
      toast.success(`Datos exportados correctamente en formato ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Error al exportar:', error);
      toast.error('Error de red al exportar datos');
    }
  };

  const handleShowEstadisticas = async () => {
    try {
      toast.info('Cargando estadísticas...');
      
      const response = await apiRequest('/registros/estadisticas/');
      
      if (!response.ok) {
        toast.error(`Error al cargar estadísticas (código ${response.status})`);
        return;
      }
      
      const stats = await response.json();
      
      // Mostrar estadísticas en un toast o modal
      const message = `
📊 Estadísticas de Registros:
• Total: ${stats.generales.total_registros}
• Facturación Total: $${stats.generales.total_facturado.toLocaleString()}
• Promedio Participantes: ${stats.generales.promedio_participantes.toFixed(1)}

📈 Por Estado Curso:
${stats.por_estado_curso.map((e: any) => `• ${e.estado}: ${e.cantidad}`).join('\n')}

💰 Por Estado Pago:
${stats.por_estado_pago.map((e: any) => `• ${e.estado}: ${e.cantidad}`).join('\n')}
      `;
      
      toast.success('Estadísticas cargadas', {
        description: 'Revisa la consola para detalles completos',
        duration: 5000
      });
      
      console.log('Estadísticas completas:', stats);
    } catch (error) {
      console.error('Error al cargar estadísticas:', error);
      toast.error('Error de red al cargar estadísticas');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      {/* CAMBIO 2: flex-grow para empujar el footer hacia abajo */}
      <div className="container mx-auto p-4 flex-grow">
        <div className="border bg-card rounded-2xl shadow-lg border-none mb-8">
          <div className="flex flex-col space-y-1.5 bg-syc-blue-dark rounded-t-2xl p-4">
            <h2 className="text-xl text-accent font-bold">
              Listado de Registros de Cursos
            </h2>
          </div>
          <div className="p-6">
            {isLoading && (
              <div className="mb-4 text-sm text-muted-foreground">
                Cargando registros de cursos...
              </div>
            )}
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value as TabValue)}
              className="w-full"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
                <TabsList className="grid w-full sm:w-auto grid-cols-3">
                  <TabsTrigger value="conSence">Cursos con Sence</TabsTrigger>
                  <TabsTrigger value="sinSence">Cursos sin Sence</TabsTrigger>
                  <TabsTrigger value="individual">Cursos Individuales</TabsTrigger>
                </TabsList>
                <div className="flex gap-2">
                  <Button
                    onClick={handleShowEstadisticas}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <BarChart3 className="w-4 h-4" />
                    Estadísticas
                  </Button>
                  <Button
                    onClick={() => handleExport('csv')}
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Exportar CSV
                  </Button>
                  <Button
                    onClick={handleCreate}
                    className="bg-syc-blue-dark text-accent hover:bg-[#023354]"
                  >
                    Nuevo registro
                  </Button>
                </div>
              </div>

              <div className="mt-4">
                <div className="mb-4">
                  <Label htmlFor="search">
                    Buscar (
                    {activeTab === "individual"
                      ? "Curso o Nombre"
                      : "Curso o Razón Social"}
                    )
                  </Label>
                  <Input
                    id="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={
                      activeTab === "individual"
                        ? "Ingrese nombre del curso o participante..."
                        : "Ingrese nombre del curso o razón social..."
                    }
                  />
                </div>

                <div className="overflow-x-auto">
                  <div className="relative w-full overflow-auto">
                    <table className="w-full caption-bottom text-sm">
                      <thead className="[&_tr]:border-b">
                        <tr className="border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50 bg-muted">
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1"
                              onClick={() => handleSort("curso")}
                            >
                              Curso
                            </button>
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1"
                              onClick={() => handleSort("nombre_razon")}
                            >
                              {activeTab === "individual"
                                ? "Nombre participante"
                                : "Razón social"}
                            </button>
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1"
                              onClick={() => handleSort("codigo_curso")}
                            >
                              Código curso
                            </button>
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1"
                              onClick={() => handleSort("fecha_inicio")}
                            >
                              Fecha inicio
                            </button>
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            <button
                              type="button"
                              className="inline-flex items-center gap-1"
                              onClick={() => handleSort("fecha_fin")}
                            >
                              Fecha fin
                            </button>
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Número participantes
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            DJP
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Estado curso
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Estado pago
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Acciones
                          </th>
                        </tr>
                      </thead>
                      <tbody className="[&_tr:last-child]:border-0">
                        {currentPageCourses.length === 0 ? (
                          <tr>
                            <td
                              colSpan={10}
                              className="p-4 text-center text-sm text-muted-foreground italic"
                            >
                              No hay registros de cursos aún. Use el botón
                              "Nuevo registro" para crear el primer registro.
                            </td>
                          </tr>
                        ) : (
                          currentPageCourses.map((course, index) => (
                            <tr
                              key={course.id_registro}
                              className={`border-b transition-colors data-[state=selected]:bg-muted hover:bg-muted/50 ${
                                index % 2 === 0 ? "bg-secondary/30" : ""
                              }`}
                            >
                              <td className="p-4 align-middle font-medium">
                                {course.nombre_curso}
                              </td>
                              <td className="p-4 align-middle">
                                {course.razon_social}
                              </td>
                              <td className="p-4 align-middle">
                                {course.codigo_curso}
                              </td>
                              <td className="p-4 align-middle">
                                {course.fecha_inicio}
                              </td>
                              <td className="p-4 align-middle">
                                {course.fecha_fin}
                              </td>
                              <td className="p-4 align-middle">
                                {course.num_participantes}
                              </td>
                              <td className="p-4 align-middle">
                                {course.djp === "Emitidos"
                                  ? "Emitidos"
                                  : `Faltan (${course.faltantes_djp})`}
                              </td>
                              <td className="p-4 align-middle">
                                {course.estado_curso}
                              </td>
                              <td className="p-4 align-middle font-medium">
                                {course.estado_pago}
                              </td>
                              <td className="p-4 align-middle">
                                <div className="flex gap-2">
                                  <Button
                                    onClick={() =>
                                      handleEdit(course.id_registro)
                                    }
                                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 text-primary-foreground h-9 rounded-md px-3 bg-green-600 hover:bg-green-700"
                                  >
                                    Editar
                                  </Button>
                                  <Button
                                    onClick={() =>
                                      handleDelete(course.id_registro)
                                    }
                                    variant="destructive"
                                    className="h-9 px-3"
                                  >
                                    Eliminar
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                </div>
                <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
                  <div>
                    Mostrando{" "}
                    {totalItems === 0 ? 0 : startIndex + 1}-
                    {Math.min(startIndex + PAGE_SIZE, totalItems)} registros
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage === 1 || totalItems === 0}
                      onClick={() =>
                        setPage((prev) => Math.max(1, prev - 1))
                      }
                    >
                      Anterior
                    </Button>
                    <span>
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
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              </div>
            </Tabs>
          </div>
        </div>
      </div>
      <Footer />
    </div>
    
  );
};

export default ListarSeguimiento;