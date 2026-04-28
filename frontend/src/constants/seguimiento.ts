// author: Javier Ignacio Loncon Barria
/**
 * Constantes centralizadas para el módulo de seguimiento
 */

// Tiempo de debounce para búsquedas
export const SEARCH_DEBOUNCE_MS = 500;

// Tamaño máximo de archivo (10MB)
export const MAX_FILE_SIZE = 10 * 1024 * 1024;

// Extensiones de archivo permitidas
export const ALLOWED_FILE_EXTENSIONS = [
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.jpg',
  '.jpeg',
  '.png'
];

// Tipos MIME permitidos
export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/png'
];

// Estados de curso
export const ESTADOS_CURSO = [
  'Pendiente',
  'Ingresado',
  'Autorizado',
  'Facturado',
  'Liquidado',
  'Rechazado'
] as const;

// Estados de pago
export const ESTADOS_PAGO = [
  'Sin Pago',
  'CE Pagada',
  'OTIC Pagada',
  'CE+OTIC Pagada'
] as const;

// Modalidades
export const MODALIDADES = [
  'E-Learning Sincrónico',
  'E-Learning Asincrónico',
  'Curso Presencial'
] as const;

// Tipos de documento
export const TIPOS_DOCUMENTO = {
  DJ: 'DJ',
  OC: 'OC',
  FACTURA: 'FACTURA',
  INFORME_CIERRE: 'INFORME_CIERRE',
  OTRO: 'OTRO'
} as const;

// Mensajes de error
export const ERROR_MESSAGES = {
  FILE_TOO_LARGE: `El archivo es muy grande. Tamaño máximo: ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
  FILE_TYPE_NOT_ALLOWED: 'Tipo de archivo no permitido',
  UPLOAD_FAILED: 'Error al subir el archivo',
  VALIDATION_FAILED: 'Error de validación en el formulario',
  SAVE_FAILED: 'Error al guardar los cambios',
  LOAD_FAILED: 'Error al cargar los datos'
};
