// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  LogOut,
  Globe,
  BookOpen,
  Facebook,
  Linkedin,
  Search,
  FileDown,
  MessageCircle,
  GraduationCap,
  FileText,
  ClipboardCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "sonner";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// --- Tipos Alineados Estrictamente a la BD ---
type Registro = {
  rut_usuario: string;
  rut_empresa: string;
  razon_social: string;
  nombre_curso: string;
  nombre_participante: string;
  diplomas: string | null;
  credencial: string | null;
  fecha_fin: string;
  propuesta_curso: string | null;
  informe_cierre: string | null;
};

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
  diplomas: string | null;
  credencial: string | null;
  propuesta_curso: string | null;
  informe_cierre: string | null;
};

type EmpresaMine = {
  rut_empresa: string;
  razon_social: string;
};

interface CursoAgrupado {
  nombre_curso: string;
  fecha_fin: string;
  propuesta_curso: string | null;
  informe_cierre: string | null;
  participantes: Registro[];
}

interface EmpresaAgrupada {
  rut_empresa: string;
  razon_social: string;
  cursos: CursoAgrupado[];
}

// --- Lógica de Agrupación: primero por razón social, luego por curso ---
const getEmpresasAgrupadasBase = (registros: Registro[]): EmpresaAgrupada[] => {
  const porEmpresa = registros.reduce<Record<string, { razon_social: string; cursoMap: Record<string, CursoAgrupado> }>>((acc, curr) => {
    if (!acc[curr.rut_empresa]) {
      acc[curr.rut_empresa] = { razon_social: curr.razon_social, cursoMap: {} };
    }
    if (!acc[curr.rut_empresa].cursoMap[curr.nombre_curso]) {
      acc[curr.rut_empresa].cursoMap[curr.nombre_curso] = {
        nombre_curso: curr.nombre_curso,
        fecha_fin: curr.fecha_fin,
        propuesta_curso: curr.propuesta_curso,
        informe_cierre: curr.informe_cierre,
        participantes: [],
      };
    }
    acc[curr.rut_empresa].cursoMap[curr.nombre_curso].participantes.push(curr);
    return acc;
  }, {});

  return Object.entries(porEmpresa).map(([rut_empresa, { razon_social, cursoMap }]) => ({
    rut_empresa,
    razon_social,
    cursos: Object.values(cursoMap),
  }));
};

// --- Componente de Botones para Documentos del Curso ---
const CourseDocsButtons = ({
  propuestaCurso,
  informeCierre,
  nombreCurso
}: {
  propuestaCurso: string | null;
  informeCierre: string | null;
  nombreCurso: string;
}) => {
  const hasPropuesta = propuestaCurso !== null;
  const hasInforme = informeCierre !== null;

  const handleDownload = (url: string | null) => {
    if (!url) return;
    window.open(url, "_blank");
  };

  return (
    <div className="flex flex-wrap gap-3 mb-4 p-4 bg-secondary/10 rounded-lg border border-secondary/20">
      <div className="flex items-center mr-auto">
        <span className="text-sm font-semibold text-syc-blue-dark mr-2">Documentación del Curso:</span>
      </div>

      <Button
        size="sm"
        disabled={!hasPropuesta}
        className={`border-none transition-colors font-medium ${
          hasPropuesta
            ? "bg-syc-blue-dark text-white hover:bg-[#023354]"
            : "bg-gray-200 text-gray-400"
        }`}
        onClick={() => handleDownload(propuestaCurso)}
      >
        <FileText className="w-4 h-4 mr-2" />
        Propuesta Técnica
      </Button>

      <Button
        size="sm"
        disabled={!hasInforme}
        className={`border-none transition-colors font-medium ${
          hasInforme
            ? "bg-accent text-syc-blue-dark hover:bg-yellow-500"
            : "bg-gray-200 text-gray-400"
        }`}
        onClick={() => handleDownload(informeCierre)}
      >
        <ClipboardCheck className="w-4 h-4 mr-2" />
        Informe Cierre
      </Button>
    </div>
  );
};

// --- Header ---
const EmpresaHeader = ({
  razonSocial,
  rutRepresentante,
}: {
  razonSocial: string;
  rutRepresentante: string;
}) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    try {
      localStorage.removeItem("accessToken");
    } catch (e) {
      console.error("Error limpiando accessToken al cerrar sesión (empresa):", e);
    }
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-primary text-primary-foreground shadow-md">
      <div className="container flex h-16 items-center">
        <a href="/vista-empresa" className="mr-6 flex items-center space-x-2">
          <span className="text-3xl font-bold text-accent">SYC</span>
          <span className="text-3xl font-bold">Chile</span>
        </a>
        <nav className="hidden items-center space-x-2 md:flex">
            <Dialog>
            <DialogTrigger asChild>
              <Button variant="ghost" className="text-white hover:bg-primary-foreground/10">
                <Mail className="mr-2 h-4 w-4" /> Contacto con SYC Chile
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Contacto SYC Chile</DialogTitle>
                <DialogDescription>
                  Puedes contactarnos a través de los siguientes medios:
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-col items-center pt-6">
                <div className="flex gap-4 w-full">
                  <Button asChild variant="outline" className="w-full">
                    <a href="https://wa.me/56947821114" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4" /> WhatsApp
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="w-full">
                    <a href="mailto:capacitacion@sycchile.com" className="flex items-center gap-2">
                      <Mail className="h-4 w-4" /> Correo
                    </a>
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </nav>
        <div className="flex flex-1 items-center justify-end space-x-4">
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10 border-2 border-accent bg-accent">
                  <AvatarFallback className="bg-accent text-syc-blue-dark font-bold text-xs">
                    {razonSocial ? razonSocial.slice(0, 2).toUpperCase() : "EX"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none text-accent">
                    {razonSocial}
                  </p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {rutRepresentante} (Representante)
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                <span>Cerrar Sesión</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

// --- Footer ---
const EmpresaFooter = () => {
  return (
    <footer className="mt-12 bg-cover bg-center py-8 text-white" style={{ backgroundImage: "url('https://carro.syc-chile.cl/wp-content/uploads/2020/08/imagen-footer.png')" }}>
      <div className="container mx-auto text-center">
        <div className="flex justify-center space-x-6 mb-4">
          <a href="https://syc-chile.cl/" target="_blank" rel="noopener noreferrer"><Globe className="h-7 w-7" /></a>
          <a href="https://sycchile.moodle.school/login/" target="_blank" rel="noopener noreferrer"><BookOpen className="h-7 w-7" /></a>
          <a href="https://www.facebook.com/sycchileconsultoriaycapacitacion" target="_blank" rel="noopener noreferrer"><Facebook className="h-7 w-7" /></a>
          <a href="https://www.linkedin.com/company/sycchile/" target="_blank" rel="noopener noreferrer"><Linkedin className="h-7 w-7" /></a>
        </div>
        <p className="text-sm">
          2026 Todos los derechos reservados. -
          <a href="https://syc-chile.cl" target="_blank" rel="noopener noreferrer" className="font-bold text-accent"> SYC CHILE</a>
        </p>
      </div>
    </footer>
  );
};

// --- Componente Principal ---
const VistaEmpresa = () => {
  const [busquedaGlobal, setBusquedaGlobal] = useState("");
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [empresas, setEmpresas] = useState<EmpresaMine[]>([]);
  const [selectedRutEmpresa, setSelectedRutEmpresa] = useState<string | null>(null);

  // Ref para evitar que fetchEmpresas se re-ejecute cuando selectedRutEmpresa cambia
  const empresasCargadasRef = useRef(false);

  const decodedToken = (() => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return null;
      const [, payload] = token.split(".");
      if (!payload) return null;
      const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
      const data = JSON.parse(json) as { rut_usuario?: string; role?: string };
      return data;
    } catch {
      return null;
    }
  })();

  const rutRepresentante = decodedToken?.rut_usuario || "-";
  const razonSocial =
    empresas.find((e) => e.rut_empresa === selectedRutEmpresa)?.razon_social ||
    registros[0]?.razon_social ||
    "-";

  // fetchEmpresas sin dependencia de selectedRutEmpresa para evitar doble llamada
  const fetchEmpresas = useCallback(async () => {
    // Solo cargar empresas una vez al montar el componente
    if (empresasCargadasRef.current) return;

    try {
      const headers = getAuthHeaders();
      const response = await fetch(`${API_BASE_URL}/empresas/mis-empresas/`, {
        headers,
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("No autorizado para ver las empresas. Inicie sesión nuevamente.");
        } else {
          toast.error(`Error al obtener empresas (código ${response.status}). Intente nuevamente.`);
        }
        setEmpresas([]);
        return;
      }

      const json = await response.json();
      const raw: EmpresaMine[] = Array.isArray(json)
        ? json
        : ((json as { results?: EmpresaMine[] }).results || []);

      console.log('🔍 DEBUG: Empresas recibidas del backend:', raw);
      console.log('🔍 DEBUG: Cantidad de empresas:', raw.length);

      setEmpresas(raw);
      empresasCargadasRef.current = true;

      // Seleccionar la primera empresa solo si aún no hay selección
      if (raw.length > 0) {
        setSelectedRutEmpresa((prev) => prev ?? raw[0].rut_empresa);
      }
    } catch (error) {
      console.error("Error al obtener empresas del representante:", error);
      toast.error("Error de red al obtener empresas. Intente nuevamente.");
      setEmpresas([]);
    }
  }, []); // Sin dependencias: se crea una sola vez

  useEffect(() => {
    fetchEmpresas();
  }, [fetchEmpresas]);

  useEffect(() => {
    // No hacer fetch si aún no se determinó la empresa seleccionada
    if (!selectedRutEmpresa) return;

    const fetchRegistros = async () => {
      try {
        const headers = getAuthHeaders();

        const url = `${API_BASE_URL}/inscripciones/participantes/?rut_empresa=${encodeURIComponent(selectedRutEmpresa)}`;
        console.log('🔍 DEBUG: Fetching inscripciones para empresa:', selectedRutEmpresa);

        const response = await fetch(url, { headers });

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            toast.error("No autorizado para ver los cursos de la empresa. Inicie sesión nuevamente.");
          } else {
            toast.error(`Error al obtener registros de cursos (código ${response.status}).`);
          }
          setRegistros([]);
          return;
        }

        const json = await response.json();
        const raw: InscripcionParticipanteApi[] = Array.isArray(json)
          ? json
          : ((json as { results?: InscripcionParticipanteApi[] }).results || []);

        console.log('🔍 DEBUG: Inscripciones recibidas:', raw.length);

        const mapped: Registro[] = raw.map((item) => ({
          rut_usuario: item.rut_usuario,
          rut_empresa: item.rut_empresa,
          razon_social: item.razon_social,
          nombre_curso: item.nombre_curso,
          nombre_participante: `${item.nombres} ${item.apellidos}`.trim(),
          diplomas: item.diplomas,
          credencial: item.credencial,
          fecha_fin: item.fecha_fin || "",
          propuesta_curso: item.propuesta_curso,
          informe_cierre: item.informe_cierre,
        }));

        setRegistros(mapped);
      } catch (error) {
        console.error("Error al obtener registros de empresa:", error);
        toast.error("Error de red al obtener los cursos de la empresa. Intente nuevamente.");
        setRegistros([]);
      }
    };

    fetchRegistros();
  }, [selectedRutEmpresa]);

  const empresasBase = getEmpresasAgrupadasBase(registros);

  const totalEmpresas = empresasBase.length;
  const totalCursos = empresasBase.reduce((sum, e) => sum + e.cursos.length, 0);
  const totalParticipantes = registros.length;
  const totalDiplomas = registros.filter((r) => Boolean(r.diplomas)).length;
  const totalCredenciales = registros.filter((r) => Boolean(r.credencial)).length;

  const q = busquedaGlobal.toLowerCase();

  const empresasFiltradas = empresasBase
    .map((empresa) => {
      const coincideEmpresa = empresa.razon_social.toLowerCase().includes(q);

      const cursosFiltrados = empresa.cursos
        .map((curso) => {
          const coincideCurso = curso.nombre_curso.toLowerCase().includes(q);
          const participantesFiltrados = curso.participantes.filter(
            (p) =>
              p.nombre_participante.toLowerCase().includes(q) ||
              p.rut_usuario.toLowerCase().includes(q)
          );

          if (coincideEmpresa || coincideCurso) return curso;
          if (participantesFiltrados.length > 0) return { ...curso, participantes: participantesFiltrados };
          return null;
        })
        .filter((c): c is CursoAgrupado => c !== null);

      if (cursosFiltrados.length > 0) return { ...empresa, cursos: cursosFiltrados };
      return null;
    })
    .filter((e): e is EmpresaAgrupada => e !== null);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <EmpresaHeader razonSocial={razonSocial} rutRepresentante={rutRepresentante} />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          
          <Card className="shadow-lg border-none">
            <CardHeader className="bg-syc-blue-dark rounded-t-lg">
              <CardTitle className="text-xl text-accent flex items-center gap-2">
                <GraduationCap className="h-6 w-6" />
                Gestión de Cursos y Participantes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">

              {empresas.length > 1 && (
                <div className="mb-6">
                  <div className="text-sm font-medium mb-2 text-syc-blue-dark">
                    Empresa
                  </div>
                  <Select
                    value={selectedRutEmpresa || undefined}
                    onValueChange={(val) => setSelectedRutEmpresa(val)}
                  >
                    <SelectTrigger className="w-full max-w-xl">
                      <SelectValue placeholder="Seleccione empresa" />
                    </SelectTrigger>
                    <SelectContent>
                      {empresas.map((e) => (
                        <SelectItem key={e.rut_empresa} value={e.rut_empresa}>
                          {e.razon_social} ({e.rut_empresa})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="border bg-card text-card-foreground rounded-xl shadow-sm">
                  <div className="p-4">
                    <div className="text-xs text-muted-foreground">Razones Sociales</div>
                    <div className="text-2xl font-bold text-syc-blue-dark">{totalEmpresas}</div>
                  </div>
                </div>
                <div className="border bg-card text-card-foreground rounded-xl shadow-sm">
                  <div className="p-4">
                    <div className="text-xs text-muted-foreground">Cursos</div>
                    <div className="text-2xl font-bold text-syc-blue-dark">{totalCursos}</div>
                  </div>
                </div>
                <div className="border bg-card text-card-foreground rounded-xl shadow-sm">
                  <div className="p-4">
                    <div className="text-xs text-muted-foreground">Participantes</div>
                    <div className="text-2xl font-bold text-syc-blue-dark">{totalParticipantes}</div>
                  </div>
                </div>
                <div className="border bg-card text-card-foreground rounded-xl shadow-sm">
                  <div className="p-4">
                    <div className="text-xs text-muted-foreground">Diplomas / Credenciales</div>
                    <div className="text-2xl font-bold text-syc-blue-dark">{totalDiplomas} / {totalCredenciales}</div>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center mb-6 relative">
                <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Buscar por Nombre del Curso, RUT o Nombre del Participante..."
                  value={busquedaGlobal}
                  onChange={(e) => setBusquedaGlobal(e.target.value)}
                  className="pl-10 text-lg py-6 shadow-sm border-secondary/40 focus-visible:ring-accent"
                />
              </div>

              <Accordion type="multiple" className="w-full space-y-4">
                {empresasFiltradas.length > 0 ? (
                  empresasFiltradas.map((empresa, empIdx) => (
                    <AccordionItem
                      key={empresa.rut_empresa}
                      value={`empresa-${empIdx}`}
                      className="border-2 border-syc-blue-dark/20 rounded-lg px-4 shadow-sm"
                    >
                      <AccordionTrigger className="hover:no-underline py-4">
                        <div className="flex flex-1 items-center justify-between pr-4">
                          <div className="text-left">
                            <div className="font-bold text-xl text-syc-blue-dark">
                              {empresa.razon_social}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5 font-mono">
                              {empresa.rut_empresa}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <span className="text-sm font-medium bg-syc-blue-dark/10 text-syc-blue-dark px-3 py-1 rounded-full">
                              {empresa.cursos.length} Curso{empresa.cursos.length !== 1 && 's'}
                            </span>
                            <span className="text-sm font-medium bg-accent/20 text-syc-blue-dark px-3 py-1 rounded-full">
                              {empresa.cursos.reduce((s, c) => s + c.participantes.length, 0)} Participante{empresa.cursos.reduce((s, c) => s + c.participantes.length, 0) !== 1 && 's'}
                            </span>
                          </div>
                        </div>
                      </AccordionTrigger>

                      <AccordionContent>
                        <div className="pt-2 pb-4 space-y-4">
                          {empresa.cursos.map((curso, curIdx) => (
                            <div
                              key={curIdx}
                              className="border border-gray-200 rounded-lg p-4 bg-gray-50/50"
                            >
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <div className="font-semibold text-base text-syc-blue-dark">
                                    {curso.nombre_curso}
                                  </div>
                                  <div className="text-xs text-muted-foreground mt-0.5">
                                    Fecha Término: <span className="font-medium">{curso.fecha_fin || '-'}</span>
                                  </div>
                                </div>
                                <span className="text-xs font-medium bg-secondary/30 text-syc-blue-dark px-3 py-1 rounded-full">
                                  {curso.participantes.length} Participante{curso.participantes.length !== 1 && 's'}
                                </span>
                              </div>

                              <CourseDocsButtons
                                propuestaCurso={curso.propuesta_curso}
                                informeCierre={curso.informe_cierre}
                                nombreCurso={curso.nombre_curso}
                              />

                              <div className="rounded-md border mt-3">
                                <Table>
                                  <TableHeader className="bg-gray-100">
                                    <TableRow>
                                      <TableHead className="font-bold text-gray-700">Participante</TableHead>
                                      <TableHead className="font-bold text-gray-700">RUT</TableHead>
                                      <TableHead className="text-center font-bold text-gray-700">Diploma</TableHead>
                                      <TableHead className="text-center font-bold text-gray-700">Credencial</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {curso.participantes.map((p) => (
                                      <TableRow key={`${p.rut_usuario}-${curso.nombre_curso}`}>
                                        <TableCell className="font-medium">{p.nombre_participante}</TableCell>
                                        <TableCell className="font-mono text-gray-600">{p.rut_usuario}</TableCell>
                                        <TableCell className="text-center">
                                          <Button
                                            size="sm"
                                            disabled={!p.diplomas}
                                            className={`border-none transition-colors font-medium shadow-sm ${
                                              p.diplomas
                                                ? "bg-accent text-syc-blue-dark hover:bg-yellow-500"
                                                : "bg-gray-100 text-gray-400"
                                            }`}
                                            onClick={() => { if (p.diplomas) window.open(p.diplomas, "_blank"); }}
                                          >
                                            <FileDown className="w-4 h-4 mr-2" />
                                            Diploma
                                          </Button>
                                        </TableCell>
                                        <TableCell className="text-center">
                                          <Button
                                            size="sm"
                                            disabled={!p.credencial}
                                            className={`border-none transition-colors font-medium shadow-sm ${
                                              p.credencial
                                                ? "bg-syc-blue-dark text-white hover:bg-[#023354]"
                                                : "bg-gray-100 text-gray-400"
                                            }`}
                                            onClick={() => { if (p.credencial) window.open(p.credencial, "_blank"); }}
                                          >
                                            <FileDown className="w-4 h-4 mr-2" />
                                            Credencial
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))
                ) : (
                  <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                    <Search className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                    <p className="text-muted-foreground text-lg">No se encontraron resultados.</p>
                    <p className="text-sm text-gray-400">Intenta buscar por razón social, curso, nombre o RUT de participante.</p>
                  </div>
                )}
              </Accordion>
            </CardContent>
          </Card>

        </div>
      </main>
      <EmpresaFooter />
    </div>
  );
};

export default VistaEmpresa;
