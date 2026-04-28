import { toast } from "sonner";
import { NUMERIC_LIMITS, NUMERIC_FIELDS } from "../types";

/**
 * Valida y formatea un valor numérico según los límites definidos
 * @param fieldName - Nombre del campo
 * @param value - Valor a validar
 * @returns Valor validado y formateado
 */
export const validateNumericField = (
  fieldName: string,
  value: string
): string => {
  // Extraer solo dígitos
  const digitsOnly = value.replace(/\D/g, "");

  if (digitsOnly === "") {
    return "";
  }

  const numValue = parseInt(digitsOnly, 10);
  const limits = NUMERIC_LIMITS[fieldName];

  if (!limits) {
    return String(numValue);
  }

  // Validar límite máximo
  if (numValue > limits.max) {
    toast.warning(
      `Máximo ${limits.max.toLocaleString("es-CL")} para ${getFieldLabel(fieldName)}`
    );
    return String(limits.max);
  }

  // Validar límite mínimo (solo si el usuario intenta guardar)
  if (numValue < limits.min && numValue !== 0) {
    return String(limits.min);
  }

  return String(numValue);
};

/**
 * Verifica si un campo es numérico
 * @param fieldName - Nombre del campo
 * @returns true si es numérico
 */
export const isNumericField = (fieldName: string): boolean => {
  return NUMERIC_FIELDS.includes(fieldName as any);
};

/**
 * Obtiene la etiqueta legible de un campo
 * @param fieldName - Nombre del campo
 * @returns Etiqueta del campo
 */
const getFieldLabel = (fieldName: string): string => {
  const labels: Record<string, string> = {
    horasAutorizadas: "Horas Autorizadas",
    numParticipantes: "Número de Participantes",
    numParticipantesAsist: "Participantes Asistentes",
    faltantesDjp: "Faltantes DJP",
    partNotasPend: "Participantes con Notas Pendientes",
    valorParticipante: "Valor por Participante",
    facturacionOtic: "Facturación OTIC",
    facturacionEmpresa: "Facturación Empresa",
  };

  return labels[fieldName] || fieldName;
};

/**
 * Formatea un número con separadores de miles
 * @param value - Valor a formatear
 * @returns Número formateado
 */
export const formatNumber = (value: number | string): string => {
  const num = typeof value === "string" ? parseInt(value, 10) : value;
  
  if (isNaN(num)) return "";
  
  return num.toLocaleString("es-CL");
};
