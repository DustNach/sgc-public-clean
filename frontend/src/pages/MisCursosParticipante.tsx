// author: Javier Loncon Barria
import { useEffect, useMemo, useState } from "react";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { FileDown, Search } from "lucide-react";
import { apiRequest } from "@/lib/apiClient";

const PAGE_SIZE = 10;

type InscripcionParticipanteApi = {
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
  cliente_id: number | null;
  cliente_nombre: string | null;
  diplomas: string | null;
  credencial: string | null;
  propuesta_curso: string | null;
  informe_cierre: string | null;
};

const MisCursosParticipante = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [items, setItems] = useState<InscripcionParticipanteApi[]>([]);
  const [search, setSearch] = useState("");
  const [clienteFilter, setClienteFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<
    "curso" | "empresa" | "fecha_inicio" | "fecha_fin"
  >("curso");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const response = await apiRequest("/inscripciones/participantes/");

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error(
              "No autorizado para ver tus cursos. Inicie sesión nuevamente."
            );
          } else {
            toast.error(
              `Error al obtener cursos (código ${response.status}). Intente nuevamente.`
            );
          }
          setItems([]);
          return;
        }

        const json = await response.json();
        const raw: InscripcionParticipanteApi[] = Array.isArray(json)
          ? json
          : ((json as { results?: InscripcionParticipanteApi[] }).results || []);

        setItems(raw);
      } catch (error) {
        console.error("Error al obtener cursos del participante:", error);
        toast.error("Error de red al obtener tus cursos. Intente nuevamente.");
        setItems([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    let base = items;

    if (clienteFilter) {
      base = base.filter((it) => (it.cliente_nombre || "") === clienteFilter);
    }

    if (!q) return base;

    return base.filter((it) => {
      const curso = (it.nombre_curso || "").toLowerCase();
      const empresa = (it.razon_social || "").toLowerCase();
      const rutEmpresa = (it.rut_empresa || "").toLowerCase();
      const cliente = (it.cliente_nombre || "").toLowerCase();
      const codigo = String(it.codigo_curso ?? "").toLowerCase();
      return (
        curso.includes(q) ||
        empresa.includes(q) ||
        cliente.includes(q) ||
        rutEmpresa.includes(q) ||
        codigo.includes(q)
      );
    });
  }, [items, search, clienteFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, clienteFilter]);

  const getSortValue = (it: InscripcionParticipanteApi) => {
    if (sortKey === "curso") return (it.nombre_curso || "").toLowerCase();
    if (sortKey === "empresa") return (it.razon_social || "").toLowerCase();
    if (sortKey === "fecha_inicio") return it.fecha_inicio || "";
    if (sortKey === "fecha_fin") return it.fecha_fin || "";
    return (it.nombre_curso || "").toLowerCase();
  };

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const aVal = getSortValue(a) as string;
      const bVal = getSortValue(b) as string;

      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, sortKey, sortDirection]);

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const currentPageItems = sorted.slice(startIndex, startIndex + PAGE_SIZE);

  const handleSort = (key: "curso" | "empresa" | "fecha_inicio" | "fecha_fin") => {
    if (sortKey === key) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
    setPage(1);
  };

  const handleOpen = (url: string | null) => {
    if (!url) return;
    window.open(url, "_blank");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <Card className="shadow-lg border-none">
            <CardHeader className="bg-syc-blue-dark rounded-t-lg">
              <CardTitle className="text-xl text-accent">Mis Cursos</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              {isLoading && (
                <div className="mb-4 text-sm text-muted-foreground">
                  Cargando cursos...
                </div>
              )}

              <div className="flex items-center mb-6 relative">
                <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Buscar por curso, empresa, cliente, RUT empresa o código..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 text-lg py-6 shadow-sm border-secondary/40 focus-visible:ring-accent"
                />
              </div>

              {/* Filtro por cliente */}
              <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted-foreground">Filtrar por cliente:</span>
                <select
                  className="border rounded-md px-2 py-1 text-sm bg-background"
                  value={clienteFilter}
                  onChange={(e) => setClienteFilter(e.target.value)}
                >
                  <option value="">Todos</option>
                  {Array.from(
                    new Set(
                      items
                        .map((it) => it.cliente_nombre)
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

              <div className="rounded-md border">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow>
                      <TableHead className="font-bold text-gray-700">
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
                      </TableHead>
                      <TableHead className="font-bold text-gray-700">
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
                      </TableHead>
                      <TableHead className="font-bold text-gray-700">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("fecha_inicio")}
                        >
                          Fecha inicio
                          {sortKey === "fecha_inicio" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </TableHead>
                      <TableHead className="font-bold text-gray-700">
                        <button
                          type="button"
                          className="inline-flex items-center gap-1"
                          onClick={() => handleSort("fecha_fin")}
                        >
                          Fecha término
                          {sortKey === "fecha_fin" && (
                            <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                          )}
                        </button>
                      </TableHead>
                      <TableHead className="text-center font-bold text-gray-700">
                        Diploma
                      </TableHead>
                      <TableHead className="text-center font-bold text-gray-700">
                        Credencial
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentPageItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-10">
                          No hay cursos para mostrar.
                        </TableCell>
                      </TableRow>
                    ) : (
                      currentPageItems.map((it) => (
                        <TableRow
                          key={`${it.rut_usuario}-${it.codigo_curso}-${it.rut_empresa}`}
                        >
                          <TableCell className="font-medium">
                            {it.nombre_curso}
                          </TableCell>
                          <TableCell>
                            {it.razon_social} ({it.rut_empresa})
                            {it.cliente_nombre && (
                              <div className="text-xs text-muted-foreground">
                                Cliente: {it.cliente_nombre}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>{it.fecha_inicio || "-"}</TableCell>
                          <TableCell>{it.fecha_fin || "-"}</TableCell>
                          <TableCell className="text-center">
                            <Button
                              size="sm"
                              disabled={!it.diplomas}
                              className={`border-none transition-colors font-medium shadow-sm ${
                                it.diplomas
                                  ? "bg-accent text-syc-blue-dark hover:bg-yellow-500"
                                  : "bg-gray-100 text-gray-400"
                              }`}
                              onClick={() => handleOpen(it.diplomas)}
                            >
                              <FileDown className="w-4 h-4 mr-2" />
                              Diploma
                            </Button>
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              size="sm"
                              disabled={!it.credencial}
                              className={`border-none transition-colors font-medium shadow-sm ${
                                it.credencial
                                  ? "bg-syc-blue-dark text-white hover:bg-[#023354]"
                                  : "bg-gray-100 text-gray-400"
                              }`}
                              onClick={() => handleOpen(it.credencial)}
                            >
                              <FileDown className="w-4 h-4 mr-2" />
                              Credencial
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
                <div>
                  Mostrando {totalItems === 0 ? 0 : startIndex + 1}-
                  {Math.min(startIndex + PAGE_SIZE, totalItems)} de {totalItems} cursos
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
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default MisCursosParticipante;
