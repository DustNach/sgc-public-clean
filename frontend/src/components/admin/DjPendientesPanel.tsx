// author: Javier Loncon Barria
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CourseStatus, PaymentStatus } from "@/utils/course";

interface RegistroDj {
  id_registro: number;
  razon_social: string;
  rut_empresa: string;
  nombre_curso: string;
  fecha_inicio: string;
  fecha_fin: string;
  djp: "Faltan" | "Emitidos";
  estado_curso: CourseStatus;
  estado_pago: PaymentStatus;
  facturacion_otic: number;
  facturacion_costo_empresa: number;
}

interface DjPendienteEmpresa {
  rut_empresa: string;
  razon_social: string;
  cantidad: number;
  montoPendiente: number;
}

interface DjPendienteDetalle extends RegistroDj {
  diasPendientes: number | null;
}

interface DjPendientesPanelProps {
  registros: RegistroDj[];
  djPendientesPorEmpresaBase: DjPendienteEmpresa[];
  djPendientesCount: number;
}

const DjPendientesPanel = ({
  registros,
  djPendientesPorEmpresaBase,
  djPendientesCount,
}: DjPendientesPanelProps) => {
  const [filtroEmpresa, setFiltroEmpresa] = useState<string>("");
  const [filtroFechaDesde, setFiltroFechaDesde] = useState<string>("");
  const [filtroFechaHasta, setFiltroFechaHasta] = useState<string>("");
  const navigate = useNavigate();

  const hoy = new Date();

  const djPendientesDetalleBase: DjPendienteDetalle[] = registros
    .filter((r) => r.djp === "Faltan")
    .map((r) => {
      const refDateStr = r.fecha_fin || r.fecha_inicio;
      let diasPendientes: number | null = null;

      if (refDateStr) {
        const refDate = new Date(refDateStr);
        const diffMs = hoy.getTime() - refDate.getTime();
        diasPendientes = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      }

      return {
        ...r,
        diasPendientes,
      };
    })
    .sort((a, b) => {
      const da = a.diasPendientes ?? -1;
      const db = b.diasPendientes ?? -1;
      return db - da;
    });

  const djPendientesDetalleFiltrada = djPendientesDetalleBase.filter((r) => {
    if (filtroEmpresa) {
      const key = r.rut_empresa || r.razon_social || "SIN_RUT";
      if (key !== filtroEmpresa) {
        return false;
      }
    }

    const refDateStr = r.fecha_fin || r.fecha_inicio;

    if (filtroFechaDesde) {
      if (!refDateStr) return false;
      const refDate = new Date(refDateStr);
      const desdeDate = new Date(filtroFechaDesde);
      if (refDate < desdeDate) return false;
    }

    if (filtroFechaHasta) {
      if (!refDateStr) return false;
      const refDate = new Date(refDateStr);
      const hastaDate = new Date(filtroFechaHasta);
      if (refDate > hastaDate) return false;
    }

    return true;
  });

  const montoTotalDjPendientes = djPendientesDetalleBase.reduce((acc, r) => {
    const monto =
      (r.facturacion_otic || 0) + (r.facturacion_costo_empresa || 0);
    return acc + monto;
  }, 0);

  const djPendientesPorEmpresaFiltrada: DjPendienteEmpresa[] = (() => {
    const map: Record<string, DjPendienteEmpresa> = {};

    djPendientesDetalleFiltrada.forEach((r) => {
      const key = r.rut_empresa || r.razon_social || "SIN_RUT";
      if (!map[key]) {
        map[key] = {
          rut_empresa: r.rut_empresa,
          razon_social: r.razon_social || "Sin razón social",
          cantidad: 0,
          montoPendiente: 0,
        };
      }
      map[key].cantidad += 1;
      const monto =
        (r.facturacion_otic || 0) + (r.facturacion_costo_empresa || 0);
      map[key].montoPendiente += monto;
    });

    return Object.values(map).sort((a, b) => b.cantidad - a.cantidad);
  })();

  if (!djPendientesDetalleBase.length && !djPendientesPorEmpresaBase.length) {
    return null;
  }

  return (
    <>
      {djPendientesCount > 0 && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0" />
          <div>
            <p className="font-semibold">Hay DJ pendientes</p>
            <p>
              Se encontraron {djPendientesCount} registros con DJ "Faltan" en {""}
              {djPendientesPorEmpresaBase.length} empresas.
            </p>
            {montoTotalDjPendientes > 0 && (
              <p className="mt-1">
                Monto estimado comprometido: {""}
                {montoTotalDjPendientes.toLocaleString("es-CL", {
                  style: "currency",
                  currency: "CLP",
                  maximumFractionDigits: 0,
                })}
              </p>
            )}
          </div>
        </div>
      )}

      {djPendientesDetalleBase.length > 0 && (
        <div className="mb-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Empresa
            </label>
            <select
              className="h-9 rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={filtroEmpresa}
              onChange={(e) => setFiltroEmpresa(e.target.value)}
            >
              <option value="">Todas</option>
              {djPendientesPorEmpresaBase.map((item) => {
                const key = item.rut_empresa || item.razon_social || "SIN_RUT";
                const label = item.rut_empresa
                  ? `${item.razon_social} (${item.rut_empresa})`
                  : item.razon_social;
                return (
                  <option key={key} value={key}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Fecha desde
            </label>
            <input
              type="date"
              className="h-9 rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={filtroFechaDesde}
              onChange={(e) => setFiltroFechaDesde(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Fecha hasta
            </label>
            <input
              type="date"
              className="h-9 rounded-md border border-input bg-background px-2 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={filtroFechaHasta}
              onChange={(e) => setFiltroFechaHasta(e.target.value)}
            />
          </div>

          {(filtroEmpresa || filtroFechaDesde || filtroFechaHasta) && (
            <div className="ml-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFiltroEmpresa("");
                  setFiltroFechaDesde("");
                  setFiltroFechaHasta("");
                }}
              >
                Limpiar filtros
              </Button>
            </div>
          )}
        </div>
      )}

      {djPendientesDetalleFiltrada.length > 0 && (
        <div className="mb-8 border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-2">
              Registros con DJ pendientes
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Detalle de cada registro con DJ "Faltan". Use el botón "Ver seguimiento" para ir directo a la ficha del curso.
            </p>
            <div className="overflow-x-auto max-h-80">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-4 text-left font-medium">Empresa</th>
                    <th className="py-2 pr-4 text-left font-medium">RUT</th>
                    <th className="py-2 pr-4 text-left font-medium">Curso</th>
                    <th className="py-2 pr-4 text-left font-medium">Inicio</th>
                    <th className="py-2 pr-4 text-right font-medium">Días pendientes</th>
                    <th className="py-2 pr-4 text-left font-medium">Estado curso</th>
                    <th className="py-2 pr-4 text-left font-medium">Estado pago</th>
                    <th className="py-2 pr-4 text-right font-medium">Monto facturado</th>
                    <th className="py-2 text-right font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {djPendientesDetalleFiltrada.slice(0, 50).map((r) => {
                    const monto =
                      (r.facturacion_otic || 0) +
                      (r.facturacion_costo_empresa || 0);
                    return (
                      <tr
                        key={r.id_registro}
                        className="border-b border-border last:border-0"
                      >
                        <td className="py-2 pr-4">{r.razon_social}</td>
                        <td className="py-2 pr-4">{r.rut_empresa}</td>
                        <td className="py-2 pr-4">{r.nombre_curso}</td>
                        <td className="py-2 pr-4">
                          {r.fecha_inicio
                            ? new Date(r.fecha_inicio).toLocaleDateString(
                                "es-CL"
                              )
                            : "-"}
                        </td>
                        <td className="py-2 pr-4 text-right">
                          {r.diasPendientes !== null ? r.diasPendientes : "-"}
                        </td>
                        <td className="py-2 pr-4">{r.estado_curso}</td>
                        <td className="py-2 pr-4">{r.estado_pago}</td>
                        <td className="py-2 pr-4 text-right">
                          {monto.toLocaleString("es-CL", {
                            style: "currency",
                            currency: "CLP",
                            maximumFractionDigits: 0,
                          })}
                        </td>
                        <td className="py-2 text-right">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => navigate(`/seguimiento-cursos/${r.id_registro}`)}
                          >
                            Ver seguimiento
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {djPendientesPorEmpresaFiltrada.length > 0 && (
        <div className="mb-8 border bg-card text-card-foreground rounded-2xl shadow-lg border-none">
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-2">
              Empresas con DJ pendientes
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Top 10 empresas ordenadas por cantidad de registros con DJ "Faltan".
            </p>
            <div className="overflow-x-auto max-h-64">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="py-2 pr-4 text-left font-medium">Empresa</th>
                    <th className="py-2 pr-4 text-left font-medium">RUT</th>
                    <th className="py-2 text-right font-medium">DJ pendientes</th>
                    <th className="py-2 pr-4 text-right font-medium">Monto pendiente</th>
                  </tr>
                </thead>
                <tbody>
                  {djPendientesPorEmpresaFiltrada.slice(0, 10).map((item) => (
                    <tr
                      key={item.rut_empresa || item.razon_social}
                      className="border-b border-border last:border-0"
                    >
                      <td className="py-2 pr-4">{item.razon_social}</td>
                      <td className="py-2 pr-4">{item.rut_empresa}</td>
                      <td className="py-2 text-right font-semibold">
                        {item.cantidad}
                      </td>
                      <td className="py-2 pr-4 text-right">
                        {item.montoPendiente.toLocaleString("es-CL", {
                          style: "currency",
                          currency: "CLP",
                          maximumFractionDigits: 0,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default DjPendientesPanel;
