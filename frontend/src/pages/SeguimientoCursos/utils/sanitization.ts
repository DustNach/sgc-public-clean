import DOMPurify from 'dompurify';

/**
 * Sanitiza texto para prevenir XSS
 * @param text - Texto a sanitizar
 * @param maxLength - Longitud máxima opcional
 * @returns Texto sanitizado
 */
export const sanitizeText = (text: string, maxLength?: number): string => {
  if (!text) return "";

  // Sanitizar HTML/scripts
  const sanitized = DOMPurify.sanitize(text, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  });

  // Limitar longitud si se especifica
  if (maxLength && sanitized.length > maxLength) {
    return sanitized.substring(0, maxLength);
  }

  return sanitized.trim();
};

/**
 * Sanitiza múltiples campos de un objeto
 * @param data - Objeto con campos a sanitizar
 * @param fields - Array de nombres de campos a sanitizar
 * @returns Objeto con campos sanitizados
 */
export const sanitizeFields = <T extends Record<string, any>>(
  data: T,
  fields: (keyof T)[]
): T => {
  const sanitized = { ...data };
  
  fields.forEach((field) => {
    if (typeof sanitized[field] === 'string') {
      sanitized[field] = sanitizeText(sanitized[field] as string) as T[keyof T];
    }
  });
  
  return sanitized;
};

/**
 * Campos que requieren sanitización en el formulario
 */
export const SANITIZABLE_FIELDS = [
  'razonSocial',
  'nombreCurso',
  'ordenCompra',
  'numeroFactura',
  'observacion',
] as const;
