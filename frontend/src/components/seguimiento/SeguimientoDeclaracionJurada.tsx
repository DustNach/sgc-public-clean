// author: Javier Loncon Barria
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SeguimientoDeclaracionJuradaProps {
  formData: {
    djp: "Faltan" | "Emitidos";
    num_participantes_asist: string;
    faltantes_djp: string;
    part_notas_pend: string;
  };
  isRejected: boolean;
  isLoadingRegistro: boolean;
  isSaving: boolean;
  setFormData: (updater: (prev: any) => any) => void;
  handleChange: (e: any) => void;
  onSave: () => void | Promise<void>;
}

const SeguimientoDeclaracionJurada = ({
  formData,
  isRejected,
  isLoadingRegistro,
  isSaving,
  setFormData,
  handleChange,
  onSave,
}: SeguimientoDeclaracionJuradaProps) => {
  const rejectedFieldClass = "border-red-500 focus-visible:ring-red-500";
  const rejectedCheckboxClass =
    "border-red-500 data-[state=checked]:bg-red-700 data-[state=checked]:border-red-700";

  return (
    <Card>
      <CardHeader className="bg-primary text-primary-foreground">
        <CardTitle>Declaración Jurada (DJ)</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="doc-dj"
              checked={formData.djp === "Emitidos"}
              onCheckedChange={(checked) => {
                const newStatus = checked ? "Emitidos" : "Faltan";
                setFormData((prev) => ({
                  ...prev,
                  djp: newStatus,
                }));
              }}
              disabled={isRejected}
              className={cn(isRejected && rejectedCheckboxClass)}
            />
            <Label htmlFor="doc-dj" className="cursor-pointer">
              Declaración Jurada (DJ) Emitida
            </Label>
          </div>

          {formData.djp === "Emitidos" && (
            <div className="space-y-4 pl-6 border-l-2 ml-3 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="num_participantes_asist">
                    N° Personas Asistentes (Hicieron Conexion)
                  </Label>
                  <Input
                    id="num_participantes_asist"
                    name="num_participantes_asist"
                    type="number"
                    min={0}
                    value={formData.num_participantes_asist}
                    onChange={handleChange}
                    placeholder="18"
                    disabled={isRejected}
                    className={cn(isRejected && rejectedFieldClass)}
                  />
                </div>
                <div>
                  <Label htmlFor="faltantes_djp">N° DJP Faltantes</Label>
                  <Input
                    id="faltantes_djp"
                    name="faltantes_djp"
                    type="number"
                    min={0}
                    value={formData.faltantes_djp}
                    onChange={handleChange}
                    placeholder="0"
                    disabled={isRejected}
                    className={cn(isRejected && rejectedFieldClass)}
                  />
                </div>
                <div>
                  <Label htmlFor="part_notas_pend">
                    N° Participantes Notas Pendientes
                  </Label>
                  <Input
                    id="part_notas_pend"
                    name="part_notas_pend"
                    type="number"
                    min={0}
                    value={formData.part_notas_pend}
                    onChange={handleChange}
                    placeholder="0"
                    disabled={isRejected}
                    className={cn(isRejected && rejectedFieldClass)}
                  />
                </div>
              </div>
            </div>
          )}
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

export default SeguimientoDeclaracionJurada;
