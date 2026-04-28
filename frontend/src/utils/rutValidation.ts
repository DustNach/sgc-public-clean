// author: Javier Ignacio Loncon Barria
/**
 * Chilean RUT validation utilities
 * Based on the modulo 11 algorithm
 */

export const cleanRut = (rut: string): string => {
  return rut.replace(/^0+|[^0-9kK]+/g, '').toUpperCase();
};

export const formatRut = (rut: string): string => {
  const cleanedRut = cleanRut(rut);
  if (cleanedRut.length < 2) return cleanedRut;

  let result = cleanedRut.slice(-4, -1) + '-' + cleanedRut.substr(cleanedRut.length - 1);
  for (let i = 4; i < cleanedRut.length; i += 3) {
    result = cleanedRut.slice(-3 - i, -i) + '.' + result;
  }
  return result;
};

export const validateRut = (rut: string): { valid: boolean; message: string } => {
  const valor = cleanRut(rut);
  
  if (valor.length < 2) {
    return { valid: false, message: 'RUT incompleto' };
  }

  const cuerpo = valor.slice(0, -1);
  const dv = valor.slice(-1).toUpperCase();

  // Minimum length check
  if (cuerpo.length < 7) {
    return {
      valid: false,
      message: 'Ingresó un RUT muy corto, el RUT debe ser mayor a 7 Dígitos. Ej: xx.xxx.xxx-x',
    };
  }

  // Calculate expected verification digit using modulo 11
  let suma = 0;
  let multiplo = 2;

  for (let i = 1; i <= cuerpo.length; i++) {
    const index = multiplo * parseInt(valor.charAt(cuerpo.length - i));
    suma = suma + index;
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  let dvEsperado: number | string = 11 - (suma % 11);

  // Handle special cases
  dvEsperado = dvEsperado === 11 ? 0 : dvEsperado === 10 ? 'K' : dvEsperado;
  const dvEsperadoStr = String(dvEsperado).toUpperCase();

  if (dvEsperadoStr !== dv) {
    return {
      valid: false,
      message: `El RUT ingresado: ${formatRut(rut)} es INCORRECTO`,
    };
  }

  return {
    valid: true,
    message: `El RUT ingresado: ${formatRut(rut)} es CORRECTO`,
  };
};
