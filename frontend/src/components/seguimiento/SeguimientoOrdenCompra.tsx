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

interface SeguimientoOrdenCompraProps {
  formData: {
    orden_compra: string;
  };
  documentStatuses: { [key: string]: boolean };
  isRejected: boolean;
  isLoadingRegistro: boolean;
  isSaving: boolean;
  handleChange: (e: any) => void;
  handleDocumentCheckboxChange: (documentName: string, checked: boolean) => void;
  onSave: () => void | Promise<void>;
}

const SeguimientoOrdenCompra = ({
  formData,
  documentStatuses,
  isRejected,
  isLoadingRegistro,
  isSaving,
  handleChange,
  handleDocumentCheckboxChange,
  onSave,
}: SeguimientoOrdenCompraProps) => {
  const rejectedFieldClass = "border-red-500 focus-visible:ring-red-500";
  const rejectedCheckboxClass =
    "border-red-500 data-[state=checked]:bg-red-700 data-[state=checked]:border-red-700";

  return (
    <Card>
      <CardHeader className="bg-primary text-primary-foreground">
        <CardTitle>Orden de Compra</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div>
            <Label htmlFor="orden_compra">Número Orden de Compra</Label>
            <Input
              id="orden_compra"
              name="orden_compra"
              value={formData.orden_compra}
              onChange={handleChange}
              placeholder="Ej: 1234..."
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="doc-oc"
              checked={documentStatuses["Orden de Compra"]}
              onCheckedChange={(checked) =>
                handleDocumentCheckboxChange("Orden de Compra", !!checked)
              }
              disabled={isRejected}
              className={cn(isRejected && rejectedCheckboxClass)}
            />
            <Label htmlFor="doc-oc" className="cursor-pointer">
              Orden de Compra Emitida
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="doc-nomina"
              checked={documentStatuses["Nómina de Participantes"]}
              onCheckedChange={(checked) =>
                handleDocumentCheckboxChange("Nómina de Participantes", !!checked)
              }
              disabled={isRejected}
              className={cn(isRejected && rejectedCheckboxClass)}
            />
            <Label htmlFor="doc-nomina" className="cursor-pointer">
              Nómina de Participantes Emitida
            </Label>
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

export default SeguimientoOrdenCompra;
