// author: Javier Loncon Barria
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

type SearchResult = {
  rut: string;
  nombre: string;
};

type CursoBD = {
  codigo_sence: string;
  nombre_curso: string;
  modalidad:
    | "E-Learning Sincrónico"
    | "E-Learning Asincrónico"
    | "Curso Presencial";
};

interface SeguimientoDatosEmpresaProps {
  formType: "conSence" | "sinSence" | "individual";
  formData: {
    razon_social: string;
    rut_empresa: string;
    nombre_curso: string;
    modalidad: string;
    fecha_propuesta: string;
    fecha_inicio: string;
    fecha_fin: string;
    horas_autorizadas: string;
    num_participantes: string;
    valor_participante: string;
  };
  isRejected: boolean;
  id_registro?: string;
  isLoadingRegistro: boolean;
  isSaving: boolean;
  razonSocialResults: SearchResult[];
  razonSocialIsLoading: boolean;
  razonSocialShowResults: boolean;
  razonSocialDebounced: string;
  setRazonSocialShowResults: (value: boolean) => void;
  courseResults: CursoBD[];
  courseIsLoading: boolean;
  courseShowResults: boolean;
  courseDebounced: string;
  setCourseShowResults: (value: boolean) => void;
  handleChange: (e: any) => void;
  handleSelectEmpresa: (result: SearchResult) => void;
  handleSelectCurso: (curso: CursoBD) => void;
  handleSelectChange: (name: string, value: string) => void;
  onSave: () => void | Promise<void>;
  onOpenRegistrarEmpresaModal: () => void;
  onOpenActualizarEmpresaModal?: (rut_empresa: string) => void;
}

const SeguimientoDatosEmpresa = ({
  formType,
  formData,
  isRejected,
  id_registro,
  isLoadingRegistro,
  isSaving,
  razonSocialResults,
  razonSocialIsLoading,
  razonSocialShowResults,
  razonSocialDebounced,
  setRazonSocialShowResults,
  courseResults,
  courseIsLoading,
  courseShowResults,
  courseDebounced,
  setCourseShowResults,
  handleChange,
  handleSelectEmpresa,
  handleSelectCurso,
  handleSelectChange,
  onSave,
  onOpenRegistrarEmpresaModal,
  onOpenActualizarEmpresaModal,
}: SeguimientoDatosEmpresaProps) => {
  const rejectedFieldClass = "border-red-500 focus-visible:ring-red-500";

  return (
    <Card>
      <CardHeader className="bg-primary text-primary-foreground">
        <CardTitle>Registro Inicial - Datos de Empresa</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-3 relative">
            <Label htmlFor="razon_social">
              {formType === "individual" ? "Nombre Participante" : "Razón Social"}
            </Label>
            <Input
              id="razon_social"
              name="razon_social"
              value={formData.razon_social}
              onChange={handleChange}
              autoComplete="off"
              onFocus={() =>
                razonSocialDebounced.length > 2 &&
                setRazonSocialShowResults(true)
              }
              onBlur={() => {
                setTimeout(() => setRazonSocialShowResults(false), 150);
              }}
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
            {razonSocialShowResults && !id_registro && (
              <div className="absolute z-10 w-full bg-card border rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto">
                {razonSocialIsLoading ? (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    Buscando...
                  </div>
                ) : razonSocialResults.length > 0 ? (
                  razonSocialResults.map((result) => (
                    <div
                      key={result.rut}
                      className="p-2 hover:bg-accent hover:text-accent-foreground cursor-pointer text-sm flex flex-col"
                      onClick={() => handleSelectEmpresa(result)}
                    >
                      <span className="font-medium">{result.nombre}</span>
                      <span className="text-xs text-muted-foreground">
                        {result.rut}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    No se encontraron resultados.
                  </div>
                )}
              </div>
            )}
            {!razonSocialShowResults && formType !== "individual" && (
              <div className="mt-2 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onOpenRegistrarEmpresaModal}
                >
                  Registrar nueva empresa
                </Button>
                {formData.rut_empresa && onOpenActualizarEmpresaModal && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenActualizarEmpresaModal(formData.rut_empresa)}
                    className="bg-blue-50 hover:bg-blue-100 border-blue-200"
                  >
                    Actualizar empresa
                  </Button>
                )}
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="rut_empresa">
              {formType === "individual" ? "RUT" : "RUT Empresa"}
            </Label>
            <div className="flex gap-2">
              <Input
                id="rut_empresa"
                name="rut_empresa"
                value={formData.rut_empresa}
                onChange={handleChange}
                placeholder="76.123.456-7"
                readOnly
                disabled={isRejected}
                className={cn(
                  "text-muted-foreground",
                  isRejected && rejectedFieldClass
                )}
              />
            </div>
          </div>

          <div className="md:col-span-2 relative">
            <Label htmlFor="nombre_curso">Nombre del Curso</Label>
            <Input
              id="nombre_curso"
              name="nombre_curso"
              value={formData.nombre_curso}
              onChange={handleChange}
              placeholder="Ej: Uso Eficiente de Excel"
              required
              autoComplete="off"
              onFocus={() =>
                courseDebounced.length > 2 && setCourseShowResults(true)
              }
              onBlur={() => {
                setTimeout(() => setCourseShowResults(false), 150);
              }}
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
            {courseShowResults && !id_registro && (
              <div className="absolute z-10 w-full bg-card border rounded-md shadow-lg mt-1 max-h-60 overflow-y-auto">
                {courseIsLoading ? (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    Buscando cursos...
                  </div>
                ) : courseResults.length > 0 ? (
                  courseResults.map((curso) => (
                    <div
                      key={curso.codigo_sence}
                      className="p-2 hover:bg-accent hover:text-accent-foreground cursor-pointer text-sm flex flex-col"
                      onClick={() => handleSelectCurso(curso)}
                    >
                      <span className="font-medium">{curso.nombre_curso}</span>
                      <span className="text-xs text-muted-foreground">
                        SENCE: {curso.codigo_sence} | {curso.modalidad}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    No se encontraron cursos.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="modalidad">Modalidad</Label>
            <Select
              name="modalidad"
              value={formData.modalidad}
              onValueChange={(value) => handleSelectChange("modalidad", value)}
              disabled={isRejected}
            >
              <SelectTrigger
                id="modalidad"
                className={cn(isRejected && rejectedFieldClass)}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="E-Learning Sincrónico">
                  E-Learning Sincrónico
                </SelectItem>
                <SelectItem value="E-Learning Asincrónico">
                  E-Learning Asincrónico
                </SelectItem>
                <SelectItem value="Curso Presencial">Curso Presencial</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="fecha_propuesta">Fecha de Propuesta</Label>
            <Input
              id="fecha_propuesta"
              name="fecha_propuesta"
              type="date"
              value={formData.fecha_propuesta}
              onChange={handleChange}
              required
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
          </div>
          <div>
            <Label htmlFor="fecha_inicio">Fecha de inicio</Label>
            <Input
              id="fecha_inicio"
              name="fecha_inicio"
              type="date"
              value={formData.fecha_inicio}
              onChange={handleChange}
              required
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
          </div>
          <div>
            <Label htmlFor="fecha_fin">Fecha de término</Label>
            <Input
              id="fecha_fin"
              name="fecha_fin"
              type="date"
              value={formData.fecha_fin}
              onChange={handleChange}
              required
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
          </div>
          <div>
            <Label htmlFor="horas_autorizadas">Horas Autorizadas</Label>
            <Input
              id="horas_autorizadas"
              name="horas_autorizadas"
              type="number"
              min={0}
              value={formData.horas_autorizadas}
              onChange={handleChange}
              placeholder="16"
              disabled={isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="num_participantes">N° Participantes</Label>
            <Input
              id="num_participantes"
              name="num_participantes"
              type="number"
              min={0}
              value={
                formType === "individual" ? "1" : formData.num_participantes
              }
              onChange={handleChange}
              readOnly={formType === "individual"}
              placeholder="20"
              required
              disabled={formType === "individual" || isRejected}
              className={cn(isRejected && rejectedFieldClass)}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="valor_participante">Valor por Participante</Label>
            <Input
              id="valor_participante"
              name="valor_participante"
              type="number"
              min={0}
              value={formData.valor_participante}
              onChange={handleChange}
              placeholder="120000"
              required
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

export default SeguimientoDatosEmpresa;
