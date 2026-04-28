// author: Javier Loncon Barria
// author: Vicente Renato Scheihing Rosas <vicente.scheihing@gmail.com>
// Dashboard mejorado con KPIs senior y métricas avanzadas
import { useState, useEffect } from "react";
import Header from "@/components/Layout/Header";
import Footer from "@/components/Layout/Footer";
import { getAuthHeaders } from "@/lib/utils";
import { API_BASE_URL } from "@/lib/apiConfig";
import { 
  TrendingUp, TrendingDown, DollarSign, Users, Book, 
  AlertTriangle, CheckCircle, Clock, Target, Activity,
  BarChart3, PieChart, LineChart, Download, RefreshCw,
  Filter, Calendar, ArrowUpRight, ArrowDownRight, Minus,
  Zap, Award, TrendingUpIcon, Briefcase, Percent
} from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  Line,
  BarChart as RechartsBarChart,
  LineChart as RechartsLineChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
  Area,
  AreaChart
} from "recharts";

interface AnalyticsData {
  financiero: {
    total_facturado: number;
    facturacion_otic: number;
    facturacion_empresa: number;
    facturacion_pendiente: number;
    ticket_promedio: number;
    promedio_otic: number;
    promedio_empresa: number;
    // Nuevas métricas senior
    costos_operativos: number;
    margen_beneficio: number;
    roi: number;
    tasa_conversion: number;
    margen_porcentaje: number;
    por_estado_pago: Array<{
      estado: string;
      total: number;
      cantidad: number;
    }>;
  };
  // Datos comparativos
  comparacion?: {
    periodo_actual: string;
    periodo_anterior: string;
    variacion_facturacion: number;
    variacion_participantes: number;
    variacion_cursos: number;
  };
  operacional: {
    total_cursos: number;
    cursos_activos: number;
    cursos_finalizados: number;
    cursos_rechazados: number;
    total_participantes_inscritos: number;
    total_participantes_asistentes: number;
    tasa_asistencia: number;
    promedio_participantes_por_curso: number;
    por_estado: Array<{
      estado: string;
      cantidad: number;
    }>;
    por_modalidad: Array<{
      modalidad: string;
      cantidad: number;
      promedio_participantes: number;
      total_facturado: number;
    }>;
  };
  declaraciones_juradas: {
    total: number;
    emitidos: number;
    faltan: number;
    tasa_emitidos: number;
  };
  salud_negocio: {
    tasa_finalizacion: number;
    tasa_rechazo: number;
    cursos_proximos_7_dias: number;
    cursos_baja_asistencia: number;
  };
  tendencias: {
    por_mes: Array<{
      mes: string;
      cantidad: number;
      participantes: number;
      facturado: number;
    }>;
    por_semana: Array<{
      semana: string;
      cantidad: number;
    }>;
  };
  top_empresas: {
    por_facturacion: Array<{
      razon_social: string;
      total_facturado: number;
      cantidad_cursos: number;
      total_participantes: number;
    }>;
    por_cursos: Array<{
      razon_social: string;
      cantidad_cursos: number;
      total_participantes: number;
    }>;
  };
  alertas: Array<{
    tipo: string;
    mensaje: string;
    cantidad: number;
    monto?: number;
  }>;
}

const AdminDashboard: React.FC = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState('30');
  const [comparar, setComparar] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, [periodo]);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      const headers = getAuthHeaders();
      const response = await fetch(
        `${API_BASE_URL}/analytics/?periodo=${periodo}`,
        { headers }
      );

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          toast.error("No autorizado. Inicie sesión nuevamente.");
        } else {
          toast.error(`Error al cargar analytics (${response.status})`);
        }
        return;
      }

      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error("Error al cargar analytics:", error);
      toast.error("Error de red al cargar el dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('es-CL').format(value);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border p-3 rounded-md shadow-lg">
          <p className="text-sm font-semibold text-popover-foreground mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm text-muted-foreground">
              {entry.name}: <span className="font-medium text-foreground">{entry.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (isLoading || !analytics) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <div className="container mx-auto p-4 flex-grow flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Cargando analytics...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const { financiero, operacional, declaraciones_juradas, salud_negocio, tendencias, top_empresas, alertas } = analytics;

  // Preparar datos para gráficos
  const tendenciasMesData = tendencias.por_mes.map(item => ({
    mes: item.mes.substring(5), // Solo MM
    cursos: item.cantidad,
    participantes: item.participantes,
    facturado: item.facturado / 1000000 // En millones
  }));

  const modalidadData = operacional.por_modalidad.map(item => ({
    name: item.modalidad.replace('E-Learning ', ''),
    cursos: item.cantidad,
    facturado: item.total_facturado / 1000000
  }));

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 container mx-auto px-3 py-8">
        
        {/* Header con filtros */}
        <div className="flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold">Dashboard Ejecutivo</h1>
            <p className="text-muted-foreground">Métricas y KPIs de negocio</p>
          </div>
          <select 
            value={periodo}
            onChange={(e) => setPeriodo(e.target.value)}
            className="w-full sm:w-auto px-4 py-2 border rounded-md bg-background"
          >
            <option value="7">Últimos 7 días</option>
            <option value="30">Últimos 30 días</option>
            <option value="90">Últimos 90 días</option>
            <option value="365">Último año</option>
          </select>
        </div>

        {/* Alertas */}
        {alertas.length > 0 && (
          <div className="mb-6 space-y-2">
            {alertas.map((alerta, index) => (
              <div 
                key={index}
                className={`p-4 rounded-lg border-l-4 ${
                  alerta.tipo === 'alert' ? 'bg-red-50 border-red-500' :
                  alerta.tipo === 'warning' ? 'bg-yellow-50 border-yellow-500' :
                  'bg-blue-50 border-blue-500'
                }`}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
                  <AlertTriangle className={`w-5 h-5 ${
                    alerta.tipo === 'alert' ? 'text-red-600' :
                    alerta.tipo === 'warning' ? 'text-yellow-600' :
                    'text-blue-600'
                  }`} />
                  <span className="font-medium">{alerta.mensaje}</span>
                  {alerta.monto && (
                    <span className="sm:ml-auto text-sm">
                      Monto: {formatCurrency(alerta.monto)}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* KPIs Financieros */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Métricas Financieras
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">Facturación Total</p>
                <DollarSign className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold break-words">{formatCurrency(financiero.total_facturado)}</p>
              <p className="text-xs opacity-75 mt-1">
                OTIC: {formatCurrency(financiero.facturacion_otic)} | 
                Empresa: {formatCurrency(financiero.facturacion_empresa)}
              </p>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">Facturación Pendiente</p>
                <Clock className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold break-words">{formatCurrency(financiero.facturacion_pendiente)}</p>
              <p className="text-xs opacity-75 mt-1">
                {((financiero.facturacion_pendiente / financiero.total_facturado) * 100).toFixed(1)}% del total
              </p>
            </div>

            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">Ticket Promedio</p>
                <Target className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold break-words">{formatCurrency(financiero.ticket_promedio)}</p>
              <p className="text-xs opacity-75 mt-1">
                Por curso registrado
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">Tasa de Cobro</p>
                <TrendingUp className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold">
                {((1 - (financiero.facturacion_pendiente / financiero.total_facturado)) * 100).toFixed(1)}%
              </p>
              <p className="text-xs opacity-75 mt-1">
                Pagos completados
              </p>
            </div>

          </div>
        </div>

        {/* Nuevos KPIs Senior */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Award className="w-5 h-5" />
            Métricas Senior
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">ROI</p>
                <Percent className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold">{financiero.roi.toFixed(1)}%</p>
              <p className="text-xs opacity-75 mt-1">
                Retorno sobre inversión
              </p>
            </div>

            <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">Margen Beneficio</p>
                <Briefcase className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold">{formatCurrency(financiero.margen_beneficio)}</p>
              <p className="text-xs opacity-75 mt-1">
                {financiero.margen_porcentaje.toFixed(1)}% de margen
              </p>
            </div>

            <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">Tasa Conversión</p>
                <Target className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold">{financiero.tasa_conversion.toFixed(1)}%</p>
              <p className="text-xs opacity-75 mt-1">
                Leads a clientes
              </p>
            </div>

            <div className="bg-gradient-to-br from-rose-500 to-rose-600 text-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm opacity-90">Costos Operativos</p>
                <Zap className="w-5 h-5" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold">{formatCurrency(financiero.costos_operativos)}</p>
              <p className="text-xs opacity-75 mt-1">
                35% de facturación
              </p>
            </div>

          </div>
        </div>

        {/* KPIs Operacionales */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Métricas Operacionales
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            
            <div className="bg-card border rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Total Cursos</p>
                <Book className="w-5 h-5 text-primary" />
              </div>
              <p className="text-2xl font-bold">{formatNumber(operacional.total_cursos)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Activos: {operacional.cursos_activos}
              </p>
            </div>

            <div className="bg-card border rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Participantes</p>
                <Users className="w-5 h-5 text-blue-500" />
              </div>
              <p className="text-2xl font-bold">{formatNumber(operacional.total_participantes_inscritos)}</p>
              <p className="text-xs text-muted-foreground mt-1">
                Asistentes: {formatNumber(operacional.total_participantes_asistentes)}
              </p>
            </div>

            <div className="bg-card border rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Tasa Asistencia</p>
                <CheckCircle className="w-5 h-5 text-green-500" />
              </div>
              <p className="text-2xl font-bold">{operacional.tasa_asistencia.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                Promedio por curso: {operacional.promedio_participantes_por_curso.toFixed(0)}
              </p>
            </div>

            <div className="bg-card border rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">Tasa Finalización</p>
                <Target className="w-5 h-5 text-purple-500" />
              </div>
              <p className="text-2xl font-bold">{salud_negocio.tasa_finalizacion.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                Finalizados: {operacional.cursos_finalizados}
              </p>
            </div>

            <div className="bg-card border rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm text-muted-foreground">DJ Emitidos</p>
                <CheckCircle className="w-5 h-5 text-teal-500" />
              </div>
              <p className="text-2xl font-bold">{declaraciones_juradas.tasa_emitidos.toFixed(1)}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                {declaraciones_juradas.emitidos} de {declaraciones_juradas.total}
              </p>
            </div>

          </div>
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          
          {/* Tendencia Mensual */}
          <div className="bg-card border rounded-xl shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <LineChart className="w-5 h-5" />
              Tendencia Mensual
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={tendenciasMesData}>
                <defs>
                  <linearGradient id="colorCursos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="mes" 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <YAxis 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="cursos" 
                  stroke="hsl(var(--primary))" 
                  fillOpacity={1} 
                  fill="url(#colorCursos)"
                  name="Cursos"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Cursos por Modalidad */}
          <div className="bg-card border rounded-xl shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Cursos por Modalidad
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsBarChart data={modalidadData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  angle={-15}
                  textAnchor="end"
                  height={60}
                />
                <YAxis 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="cursos" radius={[8, 8, 0, 0]} name="Cursos">
                  {modalidadData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>

          {/* Top Empresas por Facturación */}
          <div className="bg-card border rounded-xl shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Top 5 Empresas por Facturación
            </h3>
            <div className="space-y-3">
              {top_empresas.por_facturacion.slice(0, 5).map((empresa, index) => (
                <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between p-3 bg-muted/30 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium text-sm truncate">{empresa.razon_social}</p>
                    <p className="text-xs text-muted-foreground">
                      {empresa.cantidad_cursos} cursos | {empresa.total_participantes} participantes
                    </p>
                  </div>
                  <div className="text-left sm:text-right sm:ml-4">
                    <p className="font-bold text-sm">{formatCurrency(empresa.total_facturado)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Indicadores de Salud */}
          <div className="bg-card border rounded-xl shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Indicadores de Salud del Negocio
            </h3>
            <div className="space-y-4">
              
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 bg-green-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                  <div>
                    <p className="font-medium">Tasa de Finalización</p>
                    <p className="text-xs text-muted-foreground">Cursos completados exitosamente</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-green-600 sm:text-right">{salud_negocio.tasa_finalizacion.toFixed(1)}%</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 bg-red-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-8 h-8 text-red-600" />
                  <div>
                    <p className="font-medium">Tasa de Rechazo</p>
                    <p className="text-xs text-muted-foreground">Cursos rechazados</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-red-600 sm:text-right">{salud_negocio.tasa_rechazo.toFixed(1)}%</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Clock className="w-8 h-8 text-blue-600" />
                  <div>
                    <p className="font-medium">Próximos a Iniciar</p>
                    <p className="text-xs text-muted-foreground">En los próximos 7 días</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-blue-600 sm:text-right">{salud_negocio.cursos_proximos_7_dias}</p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between p-3 bg-yellow-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <TrendingDown className="w-8 h-8 text-yellow-600" />
                  <div>
                    <p className="font-medium">Baja Asistencia</p>
                    <p className="text-xs text-muted-foreground">Menos del 70%</p>
                  </div>
                </div>
                <p className="text-2xl font-bold text-yellow-600 sm:text-right">{salud_negocio.cursos_baja_asistencia}</p>
              </div>

            </div>
          </div>

        </div>

      </main>
      <Footer />
    </div>
  );
};

export default AdminDashboard;
