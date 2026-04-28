// Types centralizados para SeguimientoCursos
export type FormType = "conSence" | "sinSence" | "individual";

export type TipoDocumento = "Factura" | "Boleta";

export type RegistroDocumentoTipo =
  | "DJ"
  | "OC"
  | "FACTURA"
  | "INFORME_CIERRE"
  | "OTRO";

export interface RegistroDocumento {
  id: number;
  id_registro: number;
  tipo_documento: RegistroDocumentoTipo;
  file_path: string;
  original_name: string;
  uploaded_at: string;
  file_url: string | null;
}

export interface FormDataState {
  razonSocial: string;
  rutEmpresa: string;
  nombreCurso: string;
  modalidad: string;
  codigoSence: string;
  codigoCurso: string;
  horasAutorizadas: string;
  fechaPropuesta: string;
  fechaInicio: string;
  fechaFin: string;
  numParticipantes: string;
  numParticipantesAsist: string;
  partNotasPend: string;
  djp: string;
  faltantesDjp: string;
  valorParticipante: string;
  ordenCompra: string;
  numeroFactura: string;
  facturacionOtic: string;
  facturacionEmpresa: string;
  estadoCurso: string;
  estadoPago: string;
  observacion: string;
  esIndividual: boolean;
  diplomas: boolean;
  credencial: boolean;
}

export interface SearchResult {
  rut: string;
  nombre: string;
}

export interface CursoBD {
  codigo_sence: string;
  nombre_curso: string;
  modalidad:
    | "E-Learning Sincrónico"
    | "E-Learning Asincrónico"
    | "Curso Presencial";
}

export interface EmpresaFormData {
  rut_empresa: string;
  razon_social: string;
  cliente_id: string;
  rut_usuario_representante: string;
}

export interface NumericLimits {
  min: number;
  max: number;
}

export const NUMERIC_LIMITS: Record<string, NumericLimits> = {
  horasAutorizadas: { min: 1, max: 10000 },
  numParticipantes: { min: 1, max: 1000 },
  numParticipantesAsist: { min: 0, max: 1000 },
  faltantesDjp: { min: 0, max: 1000 },
  partNotasPend: { min: 0, max: 1000 },
  valorParticipante: { min: 0, max: 99999999 },
  facturacionOtic: { min: 0, max: 999999999 },
  facturacionEmpresa: { min: 0, max: 999999999 },
};

export const NUMERIC_FIELDS = [
  "horasAutorizadas",
  "numParticipantes",
  "numParticipantesAsist",
  "faltantesDjp",
  "partNotasPend",
  "valorParticipante",
  "facturacionOtic",
  "facturacionEmpresa",
] as const;
