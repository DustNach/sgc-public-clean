// author: Javier Ignacio Loncon Barria
import { z } from "zod";
import { validateRut } from "@/utils/rutValidation";

// Constantes de validación
const MIN_HORAS = 8;
const MAX_HORAS = 500;
const MIN_PARTICIPANTES = 1;
const MAX_PARTICIPANTES = 1000;
const MIN_VALOR = 0;
const MAX_VALOR = 100000000; // 100 millones
const MAX_OBSERVACION_LENGTH = 5000;
const MAX_ORDEN_COMPRA_LENGTH = 50;
const MIN_ORDEN_COMPRA_LENGTH = 3;
const MAX_FACTURA_LENGTH = 50;
const MIN_FACTURA_LENGTH = 3;

// Estados permitidos
export const ESTADOS_CURSO = [
  "Pendiente",
  "Ingresado",
  "Autorizado",
  "Facturado",
  "Liquidado",
  "Rechazado",
] as const;

export const ESTADOS_PAGO = [
  "Sin Pago",
  "CE Pagada",
  "OTIC Pagada",
  "CE+OTIC Pagada",
] as const;

export const MODALIDADES = [
  "E-Learning Sincrónico",
  "E-Learning Asincrónico",
  "Curso Presencial",
] as const;

export const DJP_OPTIONS = ["Faltan", "Emitidos"] as const;

// Schema principal del formulario de seguimiento
export const seguimientoFormSchema = z
  .object({
    // Datos de Empresa
    razonSocial: z
      .string()
      .min(3, "Razón social debe tener mínimo 3 caracteres")
      .max(150, "Razón social debe tener máximo 150 caracteres")
      .trim(),

    rutEmpresa: z
      .string()
      .min(1, "RUT es requerido")
      .refine((val) => validateRut(val).valid, {
        message: "RUT de empresa inválido",
      }),

    // Datos del Curso
    nombreCurso: z
      .string()
      .min(3, "Nombre del curso debe tener mínimo 3 caracteres")
      .max(200, "Nombre del curso debe tener máximo 200 caracteres")
      .trim(),

    modalidad: z.enum(MODALIDADES, {
      errorMap: () => ({
        message: `Modalidad debe ser: ${MODALIDADES.join(", ")}`,
      }),
    }),

    codigoSence: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num >= 10000000 && num <= 9999999999;
        },
        {
          message: "Código SENCE debe tener entre 8 y 10 dígitos",
        }
      )
      .optional(),

    codigoCurso: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num > 0;
        },
        {
          message: "Código de curso inválido",
        }
      )
      .optional(),

    horasAutorizadas: z
      .string()
      .refine(
        (val) => {
          if (!val) return false;
          const num = parseInt(val);
          return !isNaN(num) && num >= MIN_HORAS && num <= MAX_HORAS;
        },
        {
          message: `Horas autorizadas debe estar entre ${MIN_HORAS} y ${MAX_HORAS}`,
        }
      ),

    // Fechas
    fechaPropuesta: z
      .string()
      .refine((val) => !val || !isNaN(Date.parse(val)), {
        message: "Fecha propuesta inválida",
      })
      .optional(),

    fechaInicio: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Fecha de inicio inválida",
    }),

    fechaFin: z.string().refine((val) => !isNaN(Date.parse(val)), {
      message: "Fecha de fin inválida",
    }),

    // Participantes
    numParticipantes: z
      .string()
      .refine(
        (val) => {
          const num = parseInt(val);
          return (
            !isNaN(num) && num >= MIN_PARTICIPANTES && num <= MAX_PARTICIPANTES
          );
        },
        {
          message: `Número de participantes debe estar entre ${MIN_PARTICIPANTES} y ${MAX_PARTICIPANTES}`,
        }
      ),

    numParticipantesAsist: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num >= 0;
        },
        {
          message: "Número de asistentes debe ser mayor o igual a 0",
        }
      )
      .optional(),

    partNotasPend: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num >= 0;
        },
        {
          message: "Participantes con notas pendientes debe ser mayor o igual a 0",
        }
      )
      .optional(),

    // DJP
    djp: z.enum(DJP_OPTIONS, {
      errorMap: () => ({
        message: `DJP debe ser: ${DJP_OPTIONS.join(" o ")}`,
      }),
    }),

    faltantesDjp: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num >= 0;
        },
        {
          message: "Faltantes DJP debe ser mayor o igual a 0",
        }
      )
      .optional(),

    // Valores
    valorParticipante: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num >= MIN_VALOR && num <= MAX_VALOR;
        },
        {
          message: `Valor por participante debe estar entre ${MIN_VALOR} y ${MAX_VALOR}`,
        }
      )
      .optional(),

    // Orden de Compra
    ordenCompra: z
      .string()
      .min(
        MIN_ORDEN_COMPRA_LENGTH,
        `Orden de compra debe tener mínimo ${MIN_ORDEN_COMPRA_LENGTH} caracteres`
      )
      .max(
        MAX_ORDEN_COMPRA_LENGTH,
        `Orden de compra debe tener máximo ${MAX_ORDEN_COMPRA_LENGTH} caracteres`
      )
      .regex(
        /^[A-Za-z0-9\s\-]+$/,
        "Orden de compra solo puede contener letras, números, espacios y guiones"
      )
      .trim()
      .optional()
      .or(z.literal("")),

    // Facturación
    numeroFactura: z
      .string()
      .min(
        MIN_FACTURA_LENGTH,
        `Número de factura debe tener mínimo ${MIN_FACTURA_LENGTH} caracteres`
      )
      .max(
        MAX_FACTURA_LENGTH,
        `Número de factura debe tener máximo ${MAX_FACTURA_LENGTH} caracteres`
      )
      .trim()
      .optional()
      .or(z.literal("")),

    facturacionOtic: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num >= 0 && num <= MAX_VALOR;
        },
        {
          message: "Facturación OTIC inválida",
        }
      )
      .optional(),

    facturacionEmpresa: z
      .string()
      .refine(
        (val) => {
          if (!val) return true; // Opcional
          const num = parseInt(val);
          return !isNaN(num) && num >= 0 && num <= MAX_VALOR;
        },
        {
          message: "Facturación empresa inválida",
        }
      )
      .optional(),

    // Estados
    estadoCurso: z.enum(ESTADOS_CURSO, {
      errorMap: () => ({
        message: `Estado de curso debe ser: ${ESTADOS_CURSO.join(", ")}`,
      }),
    }),

    estadoPago: z.enum(ESTADOS_PAGO, {
      errorMap: () => ({
        message: `Estado de pago debe ser: ${ESTADOS_PAGO.join(", ")}`,
      }),
    }),

    // Observación
    observacion: z
      .string()
      .max(
        MAX_OBSERVACION_LENGTH,
        `Observación debe tener máximo ${MAX_OBSERVACION_LENGTH} caracteres`
      )
      .optional()
      .or(z.literal("")),

    // Flags
    esIndividual: z.boolean(),
    diplomas: z.boolean(),
    credencial: z.boolean(),
  })
  .refine(
    (data) => {
      // Validación: fecha fin debe ser posterior a fecha inicio
      if (data.fechaInicio && data.fechaFin) {
        const inicio = new Date(data.fechaInicio);
        const fin = new Date(data.fechaFin);
        return fin > inicio;
      }
      return true;
    },
    {
      message: "Fecha de fin debe ser posterior a fecha de inicio",
      path: ["fechaFin"],
    }
  )
  .refine(
    (data) => {
      // Validación: duración mínima 1 día
      if (data.fechaInicio && data.fechaFin) {
        const inicio = new Date(data.fechaInicio);
        const fin = new Date(data.fechaFin);
        const duracionDias = Math.floor(
          (fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
        );
        return duracionDias >= 1;
      }
      return true;
    },
    {
      message: "Duración mínima del curso: 1 día",
      path: ["fechaFin"],
    }
  )
  .refine(
    (data) => {
      // Validación: duración máxima 2 años
      if (data.fechaInicio && data.fechaFin) {
        const inicio = new Date(data.fechaInicio);
        const fin = new Date(data.fechaFin);
        const duracionDias = Math.floor(
          (fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
        );
        return duracionDias <= 730; // 2 años
      }
      return true;
    },
    {
      message: "Duración máxima del curso: 2 años",
      path: ["fechaFin"],
    }
  )
  .refine(
    (data) => {
      // Validación: horas por día realistas
      if (data.fechaInicio && data.fechaFin && data.horasAutorizadas) {
        const inicio = new Date(data.fechaInicio);
        const fin = new Date(data.fechaFin);
        const duracionDias = Math.floor(
          (fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)
        );
        const horas = parseInt(data.horasAutorizadas);
        if (duracionDias > 0 && horas > 0) {
          const horasPorDia = horas / duracionDias;
          return horasPorDia <= 12;
        }
      }
      return true;
    },
    {
      message:
        "Horas autorizadas exceden 12 horas/día (no realista para la duración del curso)",
      path: ["horasAutorizadas"],
    }
  )
  .refine(
    (data) => {
      // Validación: asistentes no pueden superar participantes
      if (data.numParticipantes && data.numParticipantesAsist) {
        const total = parseInt(data.numParticipantes);
        const asist = parseInt(data.numParticipantesAsist);
        return asist <= total;
      }
      return true;
    },
    {
      message: "Asistentes no pueden superar el total de participantes",
      path: ["numParticipantesAsist"],
    }
  )
  .refine(
    (data) => {
      // Validación: notas pendientes no pueden superar participantes
      if (data.numParticipantes && data.partNotasPend) {
        const total = parseInt(data.numParticipantes);
        const pend = parseInt(data.partNotasPend);
        return pend <= total;
      }
      return true;
    },
    {
      message:
        "Participantes con notas pendientes no pueden superar el total de participantes",
      path: ["partNotasPend"],
    }
  )
  .refine(
    (data) => {
      // Validación: faltantes DJP no pueden superar participantes
      if (data.numParticipantes && data.faltantesDjp) {
        const total = parseInt(data.numParticipantes);
        const faltantes = parseInt(data.faltantesDjp);
        return faltantes <= total;
      }
      return true;
    },
    {
      message: "Faltantes DJP no pueden superar el total de participantes",
      path: ["faltantesDjp"],
    }
  )
  .refine(
    (data) => {
      // Validación: si DJP = "Emitidos", faltantes debe ser 0 o vacío
      if (data.djp === "Emitidos" && data.faltantesDjp) {
        const faltantes = parseInt(data.faltantesDjp);
        return faltantes === 0 || isNaN(faltantes);
      }
      return true;
    },
    {
      message: 'Si DJP está "Emitidos", no debería haber faltantes',
      path: ["faltantesDjp"],
    }
  )
  .refine(
    (data) => {
      // Validación: coherencia de facturación con valor por participante
      if (
        data.valorParticipante &&
        data.numParticipantes &&
        (data.facturacionOtic || data.facturacionEmpresa)
      ) {
        const valorPart = parseInt(data.valorParticipante);
        const numPart = parseInt(data.numParticipantes);
        const otic = parseInt(data.facturacionOtic || "0");
        const empresa = parseInt(data.facturacionEmpresa || "0");

        const totalEsperado = valorPart * numPart;
        const totalFacturado = otic + empresa;

        if (totalEsperado > 0 && totalFacturado > 0) {
          const diferencia = Math.abs(totalFacturado - totalEsperado);
          const tolerancia = totalEsperado * 0.15; // 15% tolerancia
          return diferencia <= tolerancia;
        }
      }
      return true;
    },
    {
      message:
        "Total facturado difiere significativamente del valor esperado (valor x participantes)",
      path: ["facturacionEmpresa"],
    }
  );

export type SeguimientoFormData = z.infer<typeof seguimientoFormSchema>;
