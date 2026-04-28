// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
import { useState, useEffect } from "react";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { CourseStatus, PaymentStatus, isCursoActivo } from "@/utils/course";
import { Book, Users, Briefcase, CheckCircle, AlertTriangle, CreditCard } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart as RechartsBarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from "recharts";

// --- TIPOS BASADOS EN EL ESQUEMA SQL PROVISTO ---

// Tabla: empresa
interface EmpresaDB {
  rut_empresa: string; // PK
  razon_social: string;
  cliente_id: number | null;
  rut_usuario_representante: string | null;
}

// Tabla: registro
// Nota: Se omiten algunos campos calculados o no usados en dashboard para simplificar,
// pero se mantienen los nombres exactos de las columnas SQL.
interface RegistroDB {
  id_registro: number; // PK
  razon_social: string;
  rut_empresa: string;
  nombre_curso: string;
  modalidad: 'E-Learning Sincrónico' | 'E-Learning Asincrónico' | 'Curso Presencial';
  codigo_sence: number | null;
  codigo_curso: number | null; // ID de la versión
  fecha_propuesta: string | null; // Date string
  fecha_inicio: string; // Date string (Requerido para gráficos)
  fecha_fin: string;    // Date string
  num_participantes: number;
  num_participantes_asist: number;
  djp: "Faltan" | "Emitidos";
  // Enums exactos del SQL
  estado_curso: CourseStatus;
  estado_pago: PaymentStatus;
  facturacion_otic: number;
  facturacion_costo_empresa: number;
  // total_facturado es generado en BD, aquí lo podemos calcular o simular
  es_individual: boolean; // tinyint(1)
}

interface Estadisticas {
  totalEmpresasRegistradas: number;
  empresasConCursosActivos: number;
  cursosActivos: number;
  cursosFinalizados: number;
  djPendientes: number;
  cobrosPendientes: number;
}

const Admin = () => {
  const [registros, setRegistros] = useState<RegistroDB[]>([]);
  const [empresas, setEmpresas] = useState<EmpresaDB[]>([]);
  const [estadisticas, setEstadisticas] = useState<Estadisticas>({
    totalEmpresasRegistradas: 0,
    empresasConCursosActivos: 0,
    cursosActivos: 0,
    cursosFinalizados: 0,
    djPendientes: 0,
    cobrosPendientes: 0,
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const headers = getAuthHeaders();

      const [empresasResponse, registrosResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/empresas/`, { headers }),
        fetch(`${API_BASE_URL}/registros/`, { headers }),
      ]);

      if (!empresasResponse.ok || !registrosResponse.ok) {
        const empresasStatus = empresasResponse.status;
        const registrosStatus = registrosResponse.status;

        if (
          empresasStatus === 401 ||
          empresasStatus === 403 ||
          registrosStatus === 401 ||
          registrosStatus === 403
        ) {
          toast.error(
            "No autorizado para cargar el panel. Inicie sesión nuevamente."
          );
        } else {
          toast.error(
            `Error al obtener datos del dashboard (empresas: ${empresasStatus}, registros: ${registrosStatus}).`
          );
        }

        return;
      }

      const empresasJson = await empresasResponse.json();
      const registrosJson = await registrosResponse.json();

      const empresasData: EmpresaDB[] = Array.isArray(empresasJson)
        ? empresasJson
        : (empresasJson as { results?: EmpresaDB[] }).results || [];

      const registrosData: RegistroDB[] = Array.isArray(registrosJson)
        ? registrosJson
        : (registrosJson as { results?: RegistroDB[] }).results || [];

      setRegistros(registrosData);
      setEmpresas(empresasData);

      const registrosActivos = registrosData.filter((r) =>
        isCursoActivo(r.estado_curso)
      );

      const registrosFinalizados = registrosData.filter(
        (r) => r.estado_curso === "Liquidado"
      );

      const rutsEmpresasActivas = new Set(
        registrosActivos.map((r) => r.rut_empresa)
      );

      const djPendientes = registrosData.filter((r) => r.djp === "Faltan").length;

      const cobrosPendientes = registrosData.filter(
        (r) => r.estado_pago !== "CE+OTIC Pagada"
      ).length;

      setEstadisticas({
        totalEmpresasRegistradas: empresasData.length,
        empresasConCursosActivos: rutsEmpresasActivas.size,
        cursosActivos: registrosActivos.length,
        cursosFinalizados: registrosFinalizados.length,
        djPendientes,
        cobrosPendientes,
      });

    } catch (error) {
      console.error("Error al obtener datos de BD:", error);
      toast.error("Error de red al obtener los datos del dashboard.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- PREPARACIÓN DE DATOS PARA GRÁFICOS (Usando registros activos) ---
  
  const registrosActivosGraficos = registros.filter(r => isCursoActivo(r.estado_curso));

  // 1. Cursos por Empresa (Agrupado por razon_social)
  const cursosPorEmpresa = registrosActivosGraficos.reduce((acc, registro) => {
    const nombreEmpresa = registro.razon_social || "Desconocida";
    acc[nombreEmpresa] = (acc[nombreEmpresa] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topEmpresasData = Object.keys(cursosPorEmpresa)
    .map(empresa => ({
      name: empresa,
      cursos: cursosPorEmpresa[empresa],
    }))
    .sort((a, b) => b.cursos - a.cursos)
    .slice(0, 10);

  // 2. Cursos por Mes (Agrupado por fecha_inicio)
  const cursosPorMesObj = registrosActivosGraficos.reduce((acc, registro) => {
    if (!registro.fecha_inicio) return acc;
    
    const date = new Date(registro.fecha_inicio);
    // Clave para ordenamiento: YYYY-MM
    const yearMonthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    // Nombre para mostrar: MMM
    const monthName = date.toLocaleString('es-ES', { month: 'short' });
    const formattedMonth = monthName.charAt(0).toUpperCase() + monthName.slice(1);
    
    if (!acc[yearMonthKey]) {
      acc[yearMonthKey] = { name: formattedMonth, cursos: 0, sortKey: yearMonthKey };
    }
    acc[yearMonthKey].cursos += 1;
    return acc;
  }, {} as Record<string, { name: string, cursos: number, sortKey: string }>);

  const barChartData = Object.values(cursosPorMesObj)
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .slice(-3); // Últimos 3 meses con actividad

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border p-2 rounded-md shadow-md outline-none">
          <p className="text-sm font-semibold text-popover-foreground">{label}</p>
          <p className="text-sm text-muted-foreground">
            Cantidad: <span className="font-medium text-foreground">{payload[0].value}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 container mx-auto px-3 py-12">
        {isLoading && (
          <div className="mb-4 text-sm text-muted-foreground">
            Cargando datos del dashboard...
          </div>
        )}

        {/* KPI CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          
          {/* Card 1: Total Empresas */}
          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
            <div className="flex items-center p-6">
              <div className="p-4 rounded-full bg-blue-100 border border-blue-500 mr-4">
                <Briefcase className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <p className="text-foreground text-sm"><strong>Total Empresas</strong></p>
                <p className="text-2xl font-bold">{estadisticas.totalEmpresasRegistradas}</p>
                <p className="text-xs text-muted-foreground">En base de datos</p>
              </div>
            </div>
          </div>

          {/* Card 2: Empresas Activas */}
          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
            <div className="flex items-center p-6">
              <div className="p-4 rounded-full bg-green-100 border border-green-500 mr-4">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-foreground text-sm"><strong>Empresas Activas</strong></p>
                <p className="text-2xl font-bold">{estadisticas.empresasConCursosActivos}</p>
                <p className="text-xs text-muted-foreground">Con cursos en ejecución</p>
              </div>
            </div>
          </div>

          {/* Card 3: Cursos Activos */}
          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
            <div className="flex items-center p-6">
              <div className="p-4 rounded-full bg-purple-100 border border-purple-500 mr-4">
                <Book className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-foreground text-sm"><strong>Cursos Activos</strong></p>
                <p className="text-2xl font-bold">{estadisticas.cursosActivos}</p>
                <p className="text-xs text-muted-foreground">No liquidados/rechazados</p>
              </div>
            </div>
          </div>

          {/* Card 4: Cursos Finalizados */}
          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
            <div className="flex items-center p-6">
              <div className="p-4 rounded-full bg-slate-100 border border-slate-500 mr-4">
                <CheckCircle className="w-6 h-6 text-slate-600" />
              </div>
              <div>
                <p className="text-foreground text-sm"><strong>Cursos Finalizados</strong></p>
                <p className="text-2xl font-bold">{estadisticas.cursosFinalizados}</p>
                <p className="text-xs text-muted-foreground">Estado: Liquidado</p>
              </div>
            </div>
          </div>

          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
            <div className="flex items-center p-6">
              <div className="p-4 rounded-full bg-yellow-100 border border-yellow-500 mr-4">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-foreground text-sm"><strong>DJ Pendientes</strong></p>
                <p className="text-2xl font-bold">{estadisticas.djPendientes}</p>
                <p className="text-xs text-muted-foreground">Registros con DJ "Faltan"</p>
              </div>
            </div>
          </div>

          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
            <div className="flex items-center p-6">
              <div className="p-4 rounded-full bg-red-100 border border-red-500 mr-4">
                <CreditCard className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-foreground text-sm"><strong>Cobros Pendientes</strong></p>
                <p className="text-2xl font-bold">{estadisticas.cobrosPendientes}</p>
                <p className="text-xs text-muted-foreground">Pagos no totalmente recibidos</p>
              </div>
            </div>
          </div>

        </div>

        {/* CHARTS SECTION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* GRÁFICO 1 */}
          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none flex flex-col">
            <div className="p-6 flex-1">
              <h3 className="text-lg font-semibold mb-6">Empresas con Más Cursos Activos</h3>
              <div className="w-full h-[300px]">
                {topEmpresasData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={topEmpresasData}
                      margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        interval={0}
                        angle={-45}
                        textAnchor="end"
                        height={70}
                      />
                      <YAxis 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="cursos" radius={[4, 4, 0, 0]} maxBarSize={50}>
                         {topEmpresasData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill="hsl(var(--primary))" />
                         ))}
                      </Bar>
                    </RechartsBarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    No hay cursos activos
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* GRÁFICO 2 */}
          <div className="border bg-card text-card-foreground rounded-2xl shadow-lg border-none flex flex-col">
            <div className="p-6 flex-1">
              <h3 className="text-lg font-semibold mb-6">Cursos Activos (Últimos 3 Meses)</h3>
              <div className="w-full h-[300px]">
                {barChartData.length > 0 ? (
                   <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart
                      data={barChartData}
                      margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis 
                        dataKey="name" 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis 
                        tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="cursos" radius={[4, 4, 0, 0]} maxBarSize={50}>
                        {barChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill="hsl(var(--primary))" />
                        ))}
                      </Bar>
                    </RechartsBarChart>
                   </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    No hay cursos activos recientes
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Admin;