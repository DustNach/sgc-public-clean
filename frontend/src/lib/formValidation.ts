// author: Javier Ignacio Loncon Barria
/**
 * Utilidades de sanitización y validación de inputs para formularios
 * Previene XSS y otros ataques de inyección desde el frontend
 */

/**
 * Sanitiza una cadena de texto para prevenir XSS
 */
export function sanitizeInput(input: string): string {
  if (!input) return '';
  
  return input
    // Eliminar caracteres peligrosos
    .replace(/[<>]/g, '')
    // Escapar caracteres especiales HTML
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    // Eliminar scripts y eventos
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    // Limitar longitud
    .slice(0, 1000);
}

/**
 * Valida un RUT chileno
 */
export function validateRUT(rut: string): { valid: boolean; message: string; formatted?: string } {
  if (!rut) {
    return { valid: false, message: 'El RUT es requerido' };
  }

  // Limpiar RUT
  const cleanRut = rut.replace(/[^\dKk]/g, '');
  
  if (cleanRut.length < 2) {
    return { valid: false, message: 'RUT incompleto' };
  }

  const cuerpo = cleanRut.slice(0, -1);
  const dv = cleanRut.slice(-1).toUpperCase();

  if (cuerpo.length < 7) {
    return { valid: false, message: 'RUT muy corto (mínimo 7 dígitos)' };
  }

  // Calcular dígito verificador
  let suma = 0;
  let multiplo = 2;

  for (let i = 1; i <= cuerpo.length; i++) {
    const index = multiplo * parseInt(cuerpo.charAt(cuerpo.length - i));
    suma = suma + index;
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  let dvEsperado: number | string = 11 - (suma % 11);
  dvEsperado = dvEsperado === 11 ? 0 : dvEsperado === 10 ? 'K' : dvEsperado;
  const dvEsperadoStr = String(dvEsperado).toUpperCase();

  if (dvEsperadoStr !== dv) {
    return { valid: false, message: 'RUT inválido' };
  }

  // Formatear RUT
  const formatted = `${cuerpo.slice(0, -2)}.${cuerpo.slice(-2, -1)}.${cuerpo.slice(-1)}-${dv}`;
  
  return { valid: true, message: 'RUT válido', formatted };
}

/**
 * Valida un nombre o apellido
 */
export function validateName(name: string): { valid: boolean; message: string } {
  if (!name) {
    return { valid: false, message: 'El campo es requerido' };
  }

  const trimmed = name.trim();
  
  if (trimmed.length < 2) {
    return { valid: false, message: 'Debe tener al menos 2 caracteres' };
  }

  if (trimmed.length > 100) {
    return { valid: false, message: 'Máximo 100 caracteres' };
  }

  // Solo permitir letras, espacios y acentos
  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(trimmed)) {
    return { valid: false, message: 'Solo se permiten letras y espacios' };
  }

  return { valid: true, message: 'Válido' };
}

/**
 * Valida un correo electrónico
 */
export function validateEmail(email: string): { valid: boolean; message: string } {
  if (!email) {
    return { valid: true, message: 'Campo opcional' }; // Email es opcional
  }

  const trimmed = email.trim();
  
  if (trimmed.length > 100) {
    return { valid: false, message: 'Máximo 100 caracteres' };
  }

  // Validación básica de email
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return { valid: false, message: 'Formato de correo inválido' };
  }

  return { valid: true, message: 'Válido' };
}

/**
 * Valida un teléfono
 */
export function validatePhone(phone: string): { valid: boolean; message: string } {
  if (!phone) {
    return { valid: true, message: 'Campo opcional' }; // Teléfono es opcional
  }

  const trimmed = phone.trim();
  
  if (trimmed.length < 8) {
    return { valid: false, message: 'Mínimo 8 dígitos' };
  }

  if (trimmed.length > 20) {
    return { valid: false, message: 'Máximo 20 caracteres' };
  }

  // Permitir +, números y espacios
  if (!/^\+?[0-9\s]{8,15}$/.test(trimmed)) {
    return { valid: false, message: 'Formato inválido (8-15 dígitos, puede incluir +)' };
  }

  return { valid: true, message: 'Válido' };
}

/**
 * Valida una razón social
 */
export function validateBusinessName(name: string): { valid: boolean; message: string } {
  if (!name) {
    return { valid: false, message: 'La razón social es requerida' };
  }

  const trimmed = name.trim();
  
  if (trimmed.length < 3) {
    return { valid: false, message: 'Debe tener al menos 3 caracteres' };
  }

  if (trimmed.length > 255) {
    return { valid: false, message: 'Máximo 255 caracteres' };
  }

  // Permitir letras, números, espacios y caracteres especiales comunes
  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s\.\-&,()]+$/.test(trimmed)) {
    return { valid: false, message: 'Contiene caracteres no permitidos' };
  }

  return { valid: true, message: 'Válido' };
}

/**
 * Valida la fortaleza de una contraseña
 */
export function validatePassword(password: string): { valid: boolean; message: string; strength: 'weak' | 'medium' | 'strong' } {
  if (!password) {
    return { valid: false, message: 'La contraseña es requerida', strength: 'weak' };
  }

  if (password.length < 8) {
    return { valid: false, message: 'Mínimo 8 caracteres', strength: 'weak' };
  }

  let strength: 'weak' | 'medium' | 'strong' = 'weak';
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    numbers: /\d/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\/;']/.test(password)
  };

  const passedChecks = Object.values(checks).filter(Boolean).length;

  if (passedChecks >= 4) {
    strength = 'strong';
  } else if (passedChecks >= 3) {
    strength = 'medium';
  }

  if (passedChecks < 3) {
    return { 
      valid: false, 
      message: 'Debe incluir mayúsculas, minúsculas, números y caracteres especiales', 
      strength: 'weak' as const
    };
  }

  return { valid: true, message: 'Contraseña válida', strength };
}

/**
 * Sanitiza y valida un objeto de datos de formulario
 */
export function sanitizeFormData<T extends Record<string, any>>(
  data: T,
  validators: Partial<Record<keyof T, (value: any) => { valid: boolean; message: string }>>
): { valid: boolean; data: T; errors: Partial<Record<keyof T, string>> } {
  const sanitized: any = {};
  const errors: any = {};

  for (const [key, value] of Object.entries(data)) {
    // Sanitizar strings
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value);
    } else {
      sanitized[key] = value;
    }

    // Validar si hay validator
    const validator = validators[key as keyof T];
    if (validator) {
      const result = validator(sanitized[key]);
      if (!result.valid) {
        errors[key as keyof T] = result.message;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    data: sanitized as T,
    errors
  };
}

/**
 * Crea un validor de formulario React
 */
export function createFormValidator<T extends Record<string, any>>(
  initialData: T,
  validators: Partial<Record<keyof T, (value: any) => { valid: boolean; message: string }>>
) {
  return {
    validate: (data: T) => sanitizeFormData(data, validators),
    validators,
    initialData
  };
}
