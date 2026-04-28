// author: Javier Loncon Barria
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface SeguimientoDatosSenceProps {
  formData: {
    codigo_sence: string;
    codigo_curso: string;
  };
  isRejected: boolean;
  isLoadingRegistro: boolean;
  isSaving: boolean;
  handleChange: (e: any) => void;
  onSave: () => void | Promise<void>;
}

const SeguimientoDatosSence = ({
  formData,
  isRejected,
  isLoadingRegistro,
  isSaving,
  handleChange,
  onSave,
}: SeguimientoDatosSenceProps) => {
  const rejectedFieldClass = "border-red-500 focus-visible:ring-red-500";

  return (
    <Card>
      <CardHeader className="bg-primary text-primary-foreground">
        <CardTitle>Datos del Curso (SENCE)</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="codigo_sence">Código SENCE</Label>
            <Input
              id="codigo_sence"
              name="codigo_sence"
              value={formData.codigo_sence}
              onChange={handleChange}
              placeholder="12380..."
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
          </div>
          <div>
            <Label htmlFor="codigo_curso">Código del Curso (ID SENCE NET)</Label>
            <Input
              id="codigo_curso"
              name="codigo_curso"
              value={formData.codigo_curso}
              onChange={handleChange}
              placeholder="612...."
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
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

export default SeguimientoDatosSence;
