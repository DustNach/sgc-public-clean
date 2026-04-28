// author: Javier Ignacio Loncon Barria
import { CourseStatus, PaymentStatus } from "@/utils/course";

export type FormDataState = {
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
  djp: "Faltan" | "Emitidos";
  faltantesDjp: string;
  valorParticipante: string;
  ordenCompra: string;
  numeroFactura: string;
  facturacionOtic: string;
  facturacionEmpresa: string;
  estadoCurso: CourseStatus;
  estadoPago: PaymentStatus;
  observacion: string;
  esIndividual: boolean;
  diplomas: boolean;
  credencial: boolean;
};

export type FormType = "conSence" | "sinSence" | "individual";

export type TipoDocumentoBF = "Factura" | "Boleta";

export function generateGlosa(data: FormDataState, formType: FormType): string {
  const parts = [
    `ACTIVIDAD/CURSO: ${data.nombreCurso || "[Nombre del Curso]"}`,
    `CODIGO SENCE: ${data.codigoSence || "[Código SENCE]"}`,
    `HORAS AUTORIZADAS: ${data.horasAutorizadas || "[Horas]"}`,
    `FECHA INICIO: ${data.fechaInicio || "[Fecha Inicio]"}`,
    `FECHA FIN: ${data.fechaFin || "[Fecha Fin]"}`,
    `EMPRESA: ${data.razonSocial || "[Razón Social]"}`,
    `RUT: ${data.rutEmpresa || "[RUT Empresa]"}`,
    `N° PARTICIPANTES: ${data.numParticipantes || "[N°]"}`,
    `CODIGO CURSO: ${data.codigoCurso || "[Código]"}`,
  ];

  if (formType === "individual") {
    parts.push(`PARTICIPANTE: ${data.razonSocial || "[Nombre]"}`);
    parts.push(`RUT: ${data.rutEmpresa || "[RUT]"}`);
  }

  return parts.join(" ").trim();
}

export function buildRegistroPayloadFromFormData(
  data: FormDataState,
  tipoDocumento: TipoDocumentoBF
) {
  const parseNumber = (value: string) => {
    if (!value) return 0;
    const n = Number(value);
    if (Number.isNaN(n) || n < 0) return 0;
    return n;
  };

  const parseNullableNumber = (value: string) => {
    if (!value) return null;
    const n = Number(value);
    if (Number.isNaN(n) || n < 0) return null;
    return n;
  };

  return {
    razon_social: data.razonSocial,
    rut_empresa: data.rutEmpresa,
    nombre_curso: data.nombreCurso,
    modalidad: data.modalidad,
    codigo_sence: parseNullableNumber(data.codigoSence),
    codigo_curso: parseNullableNumber(data.codigoCurso),
    horas_autorizadas: parseNullableNumber(data.horasAutorizadas),
    fecha_propuesta: data.fechaPropuesta || null,
    fecha_inicio: data.fechaInicio || null,
    fecha_fin: data.fechaFin || null,
    num_participantes: data.numParticipantes
      ? Number(data.numParticipantes)
      : data.esIndividual
      ? 1
      : 0,
    num_participantes_asist: parseNumber(data.numParticipantesAsist),
    part_notas_pend: parseNumber(data.partNotasPend),
    djp: data.djp,
    faltantes_djp: parseNumber(data.faltantesDjp),
    valor_participante: parseNumber(data.valorParticipante),
    orden_compra: data.ordenCompra,
    numero_factura: data.numeroFactura,
    facturacion_otic: parseNumber(data.facturacionOtic),
    facturacion_costo_empresa: parseNumber(data.facturacionEmpresa),
    estado_curso: data.estadoCurso,
    estado_pago: data.estadoPago,
    observacion: data.observacion,
    es_individual: data.esIndividual,
    diplomas: data.diplomas,
    credenial: data.credencial,
    tipo_documento_bf: tipoDocumento,
  };
}
