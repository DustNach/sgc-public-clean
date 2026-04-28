// author: Javier Loncon Barria
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SeguimientoPagoFinalizacionProps {
  formType: "conSence" | "sinSence" | "individual";
  tipoDocumento: "Factura" | "Boleta";
  formData: {
    numero_factura: string;
    facturacion_otic: string;
    facturacion_costo_empresa: string;
    estado_pago: string;
    diplomas: boolean;
    credenial: boolean;
    observacion: string;
  };
  totalFacturado: number;
  documentStatuses: { [key: string]: boolean };
  isRejected: boolean;
  isLoadingRegistro: boolean;
  isSaving: boolean;
  handleChange: (e: any) => void;
  handleDocumentCheckboxChange: (name: string, checked: boolean) => void;
  handleFormCheckboxChange: (
    name: "diplomas" | "credenial",
    checked: boolean
  ) => void;
  onChangeTipoDocumento: (value: "Factura" | "Boleta") => void;
  onSave: () => void | Promise<void>;
}

const SeguimientoPagoFinalizacion = ({
  formType,
  tipoDocumento,
  formData,
  totalFacturado,
  documentStatuses,
  isRejected,
  isLoadingRegistro,
  isSaving,
  handleChange,
  handleDocumentCheckboxChange,
  handleFormCheckboxChange,
  onChangeTipoDocumento,
  onSave,
}: SeguimientoPagoFinalizacionProps) => {
  const rejectedFieldClass = "border-red-500 focus-visible:ring-red-500";
  const rejectedCheckboxClass =
    "border-red-500 data-[state=checked]:bg-red-700 data-[state=checked]:border-red-700";

  return (
    <Card>
      <CardHeader className="bg-primary text-primary-foreground">
        <CardTitle>Datos de Pago y Finalización del Curso</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* --- NUEVO: Selector Boleta/Factura solo para Individual --- */}
            {formType === "individual" && (
              <div className="md:col-span-2 mb-2">
                <Label>Tipo de Documento</Label>
                <div className="flex gap-4 mt-1">
                  <Select
                    value={tipoDocumento}
                    onValueChange={(value: "Factura" | "Boleta") =>
                      onChangeTipoDocumento(value)
                    }
                    disabled={isRejected}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Boleta">Boleta</SelectItem>
                      <SelectItem value="Factura">Factura</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="numero_factura">Número de {tipoDocumento}</Label>
              <Input
                id="numero_factura"
                name="numero_factura"
                type="text"
                value={formData.numero_factura}
                onChange={handleChange}
                placeholder="F12345"
                disabled={isRejected}
                className={cn(isRejected && rejectedFieldClass)}
              />
            </div>
          </div>
          {/* --- CAMBIO: Grilla dinámica según si es SENCE o no --- */}
          <div
            className={cn(
              "grid grid-cols-1 gap-4",
              formType === "conSence" ? "md:grid-cols-3" : "md:grid-cols-2"
            )}
          >
            {/* --- CAMBIO: Solo mostrar Facturación OTIC si es con Sence --- */}
            {formType === "conSence" && (
              <div>
                <Label htmlFor="facturacion_otic">Facturación OTIC</Label>
                <Input
                  id="facturacion_otic"
                  name="facturacion_otic"
                  type="number"
                  min={0}
                  value={formData.facturacion_otic}
                  onChange={handleChange}
                  disabled={isRejected}
                  className={cn(isRejected && rejectedFieldClass)}
                />
              </div>
            )}

            <div>
              {/* --- CAMBIO: Etiqueta dinámica --- */}
              <Label htmlFor="facturacion_costo_empresa">
                {formType === "individual"
                  ? `Valor ${tipoDocumento}`
                  : "Facturación Costo Empresa"}
              </Label>
              <Input
                id="facturacion_costo_empresa"
                name="facturacion_costo_empresa"
                type="number"
                min={0}
                value={formData.facturacion_costo_empresa}
                onChange={handleChange}
                disabled={isRejected}
                className={cn(isRejected && rejectedFieldClass)}
              />
            </div>
            <div>
              <Label htmlFor="totalFact">Total Facturado</Label>
              <Input
                id="totalFact"
                name="totalFact"
                value={totalFacturado}
                readOnly
                disabled={isRejected}
                className={cn(
                  "text-muted-foreground",
                  isRejected && rejectedFieldClass
                )}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="estado_pago">Estado de Pago</Label>
            <Select value={formData.estado_pago} disabled>
              <SelectTrigger
                id="estado_pago"
                className={cn(isRejected && rejectedFieldClass)}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Sin Pago">Sin Pago</SelectItem>
                <SelectItem value="CE Pagada">CE Pagada</SelectItem>
                <SelectItem value="OTIC Pagada">OTIC Pagada</SelectItem>
                <SelectItem value="CE+OTIC Pagada">CE+OTIC Pagada</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2 pt-4">
            <Checkbox
              id="doc-cierre"
              checked={documentStatuses["Informe de Cierre"]}
              onCheckedChange={(checked) =>
                handleDocumentCheckboxChange("Informe de Cierre", !!checked)
              }
              disabled={isRejected}
              className={cn(isRejected && rejectedCheckboxClass)}
            />
            <Label htmlFor="doc-cierre" className="cursor-pointer">
              Informe de Cierre Recibido
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="doc-diplomas"
              name="diplomas"
              checked={formData.diplomas}
              onCheckedChange={(checked) =>
                handleFormCheckboxChange("diplomas", !!checked)
              }
              disabled={isRejected}
              className={cn(isRejected && rejectedCheckboxClass)}
            />
            <Label htmlFor="doc-diplomas" className="cursor-pointer">
              Diplomas Emitidos
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="doc-credenial"
              name="credenial"
              checked={formData.credenial}
              onCheckedChange={(checked) =>
                handleFormCheckboxChange("credenial", !!checked)
              }
              disabled={isRejected}
              className={cn(isRejected && rejectedCheckboxClass)}
            />
            <Label htmlFor="doc-credenial" className="cursor-pointer">
              Credenciales Emitidas (Depende del curso)
            </Label>
          </div>

          <div>
            <Label htmlFor="observacion">Glosa</Label>
            <textarea
              id="observacion"
              name="observacion"
              value={formData.observacion}
              onChange={handleChange}
              rows={6}
              disabled={isRejected}
              className={cn(
                "flex h-auto w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                isRejected && rejectedFieldClass
              )}
            />
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end">
        <Button
          type="button"
          onClick={onSave}
          disabled={isRejected || isLoadingRegistro || isSaving}
        >
          Guardar
        </Button>
      </CardFooter>
    </Card>
  );
};

export default SeguimientoPagoFinalizacion;
