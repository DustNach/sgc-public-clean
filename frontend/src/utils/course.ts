// author: Javier Ignacio Loncon Barria
export type CourseType = "sence" | "no_sence_empresa" | "individual";

export const getCourseTypeFromCodigo = (codigo_curso: number): CourseType => {
  if (codigo_curso >= 1000000 && codigo_curso < 2000000) {
    return "individual";
  }
  if (codigo_curso >= 2000000 && codigo_curso < 3000000) {
    return "no_sence_empresa";
  }
  return "sence";
};

export const getCourseTypeDisplay = (
  courseType: CourseType
): "SENCE" | "Individual" | "Empresa (Sin SENCE)" => {
  if (courseType === "individual") return "Individual";
  if (courseType === "no_sence_empresa") return "Empresa (Sin SENCE)";
  return "SENCE";
};

export type CourseStatus =
  | "Pendiente"
  | "Ingresado"
  | "Autorizado"
  | "Facturado"
  | "Liquidado"
  | "Rechazado";

export type PaymentStatus =
  | "Sin Pago"
  | "CE Pagada"
  | "OTIC Pagada"
  | "CE+OTIC Pagada";

export const isCursoActivo = (estado: CourseStatus): boolean => {
  return estado !== "Liquidado" && estado !== "Rechazado";
};

export const isCursoFinalizado = (estado: CourseStatus): boolean => {
  return estado === "Liquidado";
};

export const getPaymentStatusFromAmounts = (
  facturacionOtic: number,
  facturacionCostoEmpresa: number
): PaymentStatus => {
  const otic = facturacionOtic || 0;
  const ce = facturacionCostoEmpresa || 0;

  if (otic > 0 && ce > 0) return "CE+OTIC Pagada";
  if (ce > 0) return "CE Pagada";
  if (otic > 0) return "OTIC Pagada";
  return "Sin Pago";
};
