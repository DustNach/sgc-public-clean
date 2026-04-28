import { toast } from "sonner";

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg',
  'image/jpg',
  'image/png',
];

export const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'jpg',
  'jpeg',
  'png',
];

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Valida un archivo antes de subirlo
 * @param file - Archivo a validar
 * @returns Resultado de la validación
 */
export const validateFile = (file: File): FileValidationResult => {
  // Validar que existe el archivo
  if (!file) {
    return {
      valid: false,
      error: 'No se seleccionó ningún archivo',
    };
  }

  // Validar tamaño
  if (file.size > MAX_FILE_SIZE) {
    const maxSizeMB = MAX_FILE_SIZE / 1024 / 1024;
    return {
      valid: false,
      error: `Archivo muy grande. Tamaño máximo: ${maxSizeMB}MB`,
    };
  }

  // Validar tamaño mínimo (evitar archivos vacíos)
  if (file.size === 0) {
    return {
      valid: false,
      error: 'El archivo está vacío',
    };
  }

  // Validar tipo MIME
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Tipo de archivo no permitido: ${file.type}. Formatos aceptados: PDF, Word, Excel, JPG, PNG`,
    };
  }

  // Validar extensión
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
    return {
      valid: false,
      error: `Extensión de archivo no permitida: .${extension}`,
    };
  }

  // Validar nombre de archivo (evitar caracteres peligrosos)
  const dangerousChars = /[<>:"|?*\x00-\x1f]/g;
  if (dangerousChars.test(file.name)) {
    return {
      valid: false,
      error: 'El nombre del archivo contiene caracteres no permitidos',
    };
  }

  return { valid: true };
};

/**
 * Valida un archivo y muestra toast de error si falla
 * @param file - Archivo a validar
 * @returns true si es válido, false si no
 */
export const validateFileWithToast = (file: File): boolean => {
  const result = validateFile(file);
  
  if (!result.valid && result.error) {
    toast.error(result.error);
    return false;
  }
  
  return true;
};

/**
 * Formatea el tamaño de archivo en formato legible
 * @param bytes - Tamaño en bytes
 * @returns String formateado (ej: "2.5 MB")
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};
