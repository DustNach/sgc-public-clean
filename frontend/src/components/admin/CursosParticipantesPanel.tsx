// author: Javier Loncon Barria
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { API_BASE_URL } from "@/lib/apiConfig";
import { getAuthHeaders } from "@/lib/utils";
import { toast } from "sonner";

interface InscripcionParticipante {
  rut_usuario: string;
  codigo_curso: number;
  nombre_curso: string;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  rut_empresa: string;
  razon_social: string;
}

type Periodo = "all" | "last12" | "year";
type Vista = "curso" | "empresaCurso";

type SortDirection = "asc" | "desc";
type SortKeyCurso = "curso" | "participantes";
type SortKeyEmpresaCurso = "empresa" | "curso" | "participantes";

interface RankingCurso {
  nombre_curso: string;
  totalParticipantes: number;
  totalAsistentes: number;
  totalCursos: number;
}

interface RankingEmpresaCurso {
  rut_empresa: string;
  razon_social: string;
  nombre_curso: string;
  totalParticipantes: number;
  totalAsistentes: number;
  totalCursos: number;
}

const CursosParticipantesPanel = () => {
  const [inscripciones, setInscripciones] = useState<InscripcionParticipante[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>("last12");
  const [vista, setVista] = useState<Vista>("curso");
  const [sortCurso, setSortCurso] = useState<{
    key: SortKeyCurso;
    dir: SortDirection;
  }>({ key: "participantes", dir: "desc" });
  const [sortEmpresaCurso, setSortEmpresaCurso] = useState<{
    key: SortKeyEmpresaCurso;
    dir: SortDirection;
  }>({ key: "participantes", dir: "desc" });

  useEffect(() => {
    const fetchInscripciones = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const headers = getAuthHeaders();
        // Paginación DRF: vamos recorriendo todas las páginas para obtener el histórico completo.
        let url = `${API_BASE_URL}/inscripciones/participantes/?page_size=200`;
        const acumuladas: InscripcionParticipante[] = [];

        while (url) {
          const response = await fetch(url, { headers });

          if (!response.ok) {
            const status = response.status;
            let message = `Error al obtener inscripciones/participantes (status ${status}).`;

            if (status === 401 || status === 403) {
              message =
                "No autorizado para cargar participantes por curso. Inicie sesión nuevamente.";
            }

            toast.error(message);
            setError(message);
            break;
          }

          const json = await response.json();
          const pageData: InscripcionParticipante[] = Array.isArray(json)
            ? json
            : json.results || [];
          acumuladas.push(...pageData);

          if (Array.isArray(json) || !json.next) {
            break;
          }

          url = json.next;
        }

        setInscripciones(acumuladas);
      } catch (err) {
        console.error("Error al obtener inscripciones/participantes:", err);
        const message = "Error de red al obtener participantes por curso.";
        toast.error(message);
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInscripciones();
  }, []);

  const inscripcionesFiltradas = useMemo(() => {
    if (!inscripciones.length) return [] as InscripcionParticipante[];

    if (periodo === "all") {
      return inscripciones;
    }

    const hoy = new Date();
    let desde: Date;
    let hasta: Date | null = null;

    if (periodo === "last12") {
      desde = new Date(hoy);
      desde.setFullYear(hoy.getFullYear() - 1);
    } else {
      desde = new Date(hoy.getFullYear(), 0, 1);
      hasta = new Date(hoy.getFullYear(), 11, 31, 23, 59, 59, 999);
    }

    return inscripciones.filter((i) => {
      const refDateStr = i.fecha_inicio || i.fecha_fin;
      if (!refDateStr) return false;
      const d = new Date(refDateStr);
      if (Number.isNaN(d.getTime())) return false;
      if (d < desde) return false;
      if (hasta && d > hasta) return false;
      return true;
    });
  }, [inscripciones, periodo]);

  const totalParticipantes = inscripcionesFiltradas.length;

  const totalCursos = useMemo(() => {
    const codigos = new Set<number>();
    inscripcionesFiltradas.forEach((i) => {
      if (typeof i.codigo_curso === "number") {
        codigos.add(i.codigo_curso);
      }
    });
    return codigos.size;
  }, [inscripcionesFiltradas]);

  const promedioParticipantes =
    totalCursos > 0 ? Math.round(totalParticipantes / totalCursos) : 0;

  // Desde este endpoint no tenemos detalle de asistencia por participante,
  // por lo que dejamos la tasa como no disponible.
  const totalAsistentes = 0;
  const tasaAsistenciaGlobal: number | null = null;

  const rankingCursos: RankingCurso[] = useMemo(() => {
    if (vista !== "curso") return [];

    const map: Record<
      string,
      RankingCurso & { codigosCurso: Set<number | null> }
    > = {};

    inscripcionesFiltradas.forEach((i) => {
      const nombreCurso = i.nombre_curso || "Sin nombre";
      if (!map[nombreCurso]) {
        map[nombreCurso] = {
          nombre_curso: nombreCurso,
          totalParticipantes: 0,
          totalAsistentes: 0,
          totalCursos: 0,
          codigosCurso: new Set<number | null>(),
        };
      }

      const entry = map[nombreCurso];
      entry.totalParticipantes += 1;
      if (!entry.codigosCurso.has(i.codigo_curso)) {
        entry.codigosCurso.add(i.codigo_curso);
        entry.totalCursos += 1;
      }
    });

    const items = Object.values(map).map(({ codigosCurso, ...rest }) => rest);

    const sorted = [...items].sort((a, b) => {
      if (sortCurso.key === "curso") {
        const cmp = a.nombre_curso.localeCompare(b.nombre_curso, "es-CL", {
          sensitivity: "base",
        });
        return sortCurso.dir === "asc" ? cmp : -cmp;
      }

      // Default: ordenar por participantes
      const cmp = a.totalParticipantes - b.totalParticipantes;
      return sortCurso.dir === "asc" ? cmp : -cmp;
    });

    return sorted.slice(0, 10);
  }, [inscripcionesFiltradas, vista, sortCurso]);

  const rankingEmpresaCurso: RankingEmpresaCurso[] = useMemo(() => {
    if (vista !== "empresaCurso") return [];

    const map: Record<string, RankingEmpresaCurso> = {};

    inscripcionesFiltradas.forEach((i) => {
      const rut = i.rut_empresa || "SIN_RUT";
      const nombreCurso = i.nombre_curso || "Sin nombre";
      const key = `${rut}__${i.codigo_curso ?? nombreCurso}`;

      if (!map[key]) {
        map[key] = {
          rut_empresa: rut,
          razon_social: i.razon_social || "Sin razón social",
          nombre_curso: nombreCurso,
          totalParticipantes: 0,
          totalAsistentes: 0,
          totalCursos: 1,
        };
      }

      map[key].totalParticipantes += 1;
    });

    const items = Object.values(map);

    const sorted = [...items].sort((a, b) => {
      if (sortEmpresaCurso.key === "empresa") {
        const cmp = a.razon_social.localeCompare(b.razon_social, "es-CL", {
          sensitivity: "base",
        });
        return sortEmpresaCurso.dir === "asc" ? cmp : -cmp;
      }

      if (sortEmpresaCurso.key === "curso") {
        const cmp = a.nombre_curso.localeCompare(b.nombre_curso, "es-CL", {
          sensitivity: "base",
        });
        return sortEmpresaCurso.dir === "asc" ? cmp : -cmp;
      }

      // Default: ordenar por participantes
      const cmp = a.totalParticipantes - b.totalParticipantes;
      return sortEmpresaCurso.dir === "asc" ? cmp : -cmp;
    });

    return sorted.slice(0, 10);
  }, [inscripcionesFiltradas, vista, sortEmpresaCurso]);

  const hayDatos = inscripcionesFiltradas.length > 0;

  const toggleSortCurso = (key: SortKeyCurso) => {
    setSortCurso((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "curso" ? "asc" : "desc" }
    );
  };

  const toggleSortEmpresaCurso = (key: SortKeyEmpresaCurso) => {
    setSortEmpresaCurso((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "empresa" || key === "curso" ? "asc" : "desc" }
    );
  };

  return (
    <div className="mb-8 border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
      <div className="p-6">
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <h3 className="text-lg font-semibold">Participantes por curso</h3>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Período:</span>
            <div className="flex gap-1">
              <Button
                size="xs"
                variant={periodo === "all" ? "default" : "outline"}
                onClick={() => setPeriodo("all")}
              >
                Todo
              </Button>
              <Button
                size="xs"
                variant={periodo === "last12" ? "default" : "outline"}
                onClick={() => setPeriodo("last12")}
              >
                Últimos 12 meses
              </Button>
              <Button
                size="xs"
                variant={periodo === "year" ? "default" : "outline"}
                onClick={() => setPeriodo("year")}
              >
                Año calendario actual
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Vista:</span>
            <div className="flex gap-1">
              <Button
                size="xs"
                variant={vista === "curso" ? "default" : "outline"}
                onClick={() => setVista("curso")}
              >
                Por curso
              </Button>
              <Button
                size="xs"
                variant={vista === "empresaCurso" ? "default" : "outline"}
                onClick={() => setVista("empresaCurso")}
              >
                Por empresa y curso
              </Button>
            </div>
          </div>
        </div>

        {hayDatos ? (
          <>
            <div className="mb-4 grid grid-cols-1 gap-3 text-xs text-muted-foreground sm:grid-cols-3">
              <div className="rounded-lg border px-3 py-2">
                <p className="mb-1 font-medium text-foreground text-xs">
                  Participantes totales
                </p>
                <p className="text-lg font-semibold text-foreground">
                  {totalParticipantes.toLocaleString("es-CL")}
                </p>
              </div>
              <div className="rounded-lg border px-3 py-2">
                <p className="mb-1 font-medium text-foreground text-xs">
                  Promedio participantes / curso
                </p>
                <p className="text-lg font-semibold text-foreground">
                  {promedioParticipantes.toLocaleString("es-CL")}
                </p>
              </div>
              <div className="rounded-lg border px-3 py-2">
                <p className="mb-1 font-medium text-foreground text-xs">
                  Tasa asistencia global
                </p>
                <p className="text-lg font-semibold text-foreground">
                  {tasaAsistenciaGlobal !== null
                    ? `${tasaAsistenciaGlobal.toLocaleString("es-CL")} %`
                    : "-"}
                </p>
              </div>
            </div>

            {vista === "curso" && rankingCursos.length > 0 && (
              <div className="overflow-x-auto max-h-80 text-sm">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th
                        className="py-2 pr-4 text-left font-medium cursor-pointer"
                        onClick={() => toggleSortCurso("curso")}
                      >
                        Curso
                      </th>
                      <th
                        className="py-2 pr-4 text-right font-medium cursor-pointer"
                        onClick={() => toggleSortCurso("participantes")}
                      >
                        Participantes
                      </th>
                      <th className="py-2 pr-4 text-right font-medium">Asistentes</th>
                      <th className="py-2 pr-4 text-right font-medium">Tasa asistencia</th>
                      <th className="py-2 text-right font-medium">Nº cursos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankingCursos.map((item) => {
                      const tasa =
                        item.totalParticipantes > 0
                          ? (item.totalAsistentes / item.totalParticipantes) * 100
                          : null;
                      return (
                        <tr
                          key={item.nombre_curso}
                          className="border-b border-border last:border-0"
                        >
                          <td className="py-2 pr-4">{item.nombre_curso}</td>
                          <td className="py-2 pr-4 text-right">
                            {item.totalParticipantes.toLocaleString("es-CL")}
                          </td>
                          <td className="py-2 pr-4 text-right">
                            {item.totalAsistentes.toLocaleString("es-CL")}
                          </td>
                          <td className="py-2 pr-4 text-right">
                            {tasa !== null
                              ? `${tasa.toFixed(1).replace(".", ",")} %`
                              : "-"}
                          </td>
                          <td className="py-2 text-right">{item.totalCursos}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {vista === "empresaCurso" && rankingEmpresaCurso.length > 0 && (
              <div className="overflow-x-auto max-h-80 text-sm">
                <table className="min-w-full">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th
                        className="py-2 pr-4 text-left font-medium cursor-pointer"
                        onClick={() => toggleSortEmpresaCurso("empresa")}
                      >
                        Empresa
                      </th>
                      <th className="py-2 pr-4 text-left font-medium">RUT</th>
                      <th
                        className="py-2 pr-4 text-left font-medium cursor-pointer"
                        onClick={() => toggleSortEmpresaCurso("curso")}
                      >
                        Curso
                      </th>
                      <th
                        className="py-2 pr-4 text-right font-medium cursor-pointer"
                        onClick={() => toggleSortEmpresaCurso("participantes")}
                      >
                        Participantes
                      </th>
                      <th className="py-2 pr-4 text-right font-medium">Asistentes</th>
                      <th className="py-2 text-right font-medium">Nº cursos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rankingEmpresaCurso.map((item) => (
                      <tr
                        key={`${item.rut_empresa}__${item.nombre_curso}`}
                        className="border-b border-border last:border-0"
                      >
                        <td className="py-2 pr-4">{item.razon_social}</td>
                        <td className="py-2 pr-4">{item.rut_empresa}</td>
                        <td className="py-2 pr-4">{item.nombre_curso}</td>
                        <td className="py-2 pr-4 text-right">
                          {item.totalParticipantes.toLocaleString("es-CL")}
                        </td>
                        <td className="py-2 pr-4 text-right">
                          {item.totalAsistentes.toLocaleString("es-CL")}
                        </td>
                        <td className="py-2 text-right">{item.totalCursos}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            No hay registros en el período seleccionado.
          </p>
        )}
      </div>
    </div>
  );
};

export default CursosParticipantesPanel;
