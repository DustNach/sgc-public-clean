// author: Javier Ignacio Loncon Barria
/**
 * Utilidad para generar mensajes de error descriptivos y amigables
 */

interface ErrorResponse {
  detail?: string;
  errors?: Record<string, string | string[]>;
  status?: number;
  message?: string;
}

/**
 * Obtiene un mensaje de error descriptivo basado en el error y contexto
 * @param error - El error capturado
 * @param context - Contexto de la operación (ej: "crear empresa", "guardar curso")
 * @returns Mensaje de error descriptivo
 */
export const getErrorMessage = (error: any, context: string): string => {
  // Error de red (fetch failed)
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return `No se pudo conectar al servidor. Verifique su conexión a internet.`;
  }

  // Error HTTP con detalle del backend
  if (error?.detail) {
    return error.detail;
  }

  // Errores de validación (objeto con múltiples campos)
  if (error?.errors) {
    const firstErrorKey = Object.keys(error.errors)[0];
    const firstError = error.errors[firstErrorKey];
    const errorMessage = Array.isArray(firstError) ? firstError[0] : String(firstError);
    return `${firstErrorKey}: ${errorMessage}`;
  }

  // Error por código HTTP
  if (error?.status) {
    const statusMessages: Record<number, string> = {
      400: `Datos inválidos al ${context}. Revise los campos obligatorios.`,
      401: `Sesión expirada. Por favor, inicie sesión nuevamente.`,
      403: `No tiene permisos para ${context}.`,
      404: `El recurso para ${context} no fue encontrado. Puede haber sido eliminado.`,
      409: `Conflicto: El registro ya existe o está en uso.`,
      422: `Datos inválidos al ${context}. Verifique los campos.`,
      500: `Error del servidor al ${context}. Intente nuevamente más tarde.`,
      503: `Servicio no disponible. Intente nuevamente en unos minutos.`,
    };
    return statusMessages[error.status] || `Error al ${context} (código ${error.status})`;
  }

  // Error genérico
  return `Error inesperado al ${context}. Por favor, intente nuevamente.`;
};

/**
 * Extrae errores de validación de una respuesta del backend
 * @param errorData - Datos del error del backend
 * @returns Objeto con errores por campo
 */
export const extractValidationErrors = (errorData: any): Record<string, string> => {
  const errors: Record<string, string> = {};

  if (errorData?.errors) {
    Object.entries(errorData.errors).forEach(([field, messages]) => {
      if (Array.isArray(messages)) {
        errors[field] = messages[0];
      } else {
        errors[field] = String(messages);
      }
    });
  }

  return errors;
};

/**
 * Formatea un mensaje de error para mostrar al usuario
 * @param field - Nombre del campo
 * @param message - Mensaje de error
 * @returns Mensaje formateado
 */
export const formatFieldError = (field: string, message: string): string => {
  const fieldNames: Record<string, string> = {
    rut_empresa: "RUT de empresa",
    razon_social: "Razón social",
    rut_usuario: "RUT de usuario",
    nombres: "Nombres",
    apellidos: "Apellidos",
    correo: "Correo electrónico",
    telefono: "Teléfono",
    contrasena: "Contraseña",
    fecha_inicio: "Fecha de inicio",
    fecha_fin: "Fecha de término",
    nombre_curso: "Nombre del curso",
    codigo_sence: "Código SENCE",
  };

  const fieldLabel = fieldNames[field] || field;
  return `${fieldLabel}: ${message}`;
};
