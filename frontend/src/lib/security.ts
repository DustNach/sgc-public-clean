// author: Javier Ignacio Loncon Barria
/**
 * Utilidades de seguridad para el frontend
 * Validación de tokens, roles y manejo seguro de autenticación
 */

export interface JWTPayload {
  user_id: number;
  role: 'ADMIN' | 'EMPRESA' | 'PARTICIPANTE' | 'DESCONOCIDO';
  exp?: number;
  iat?: number;
  jti?: string;
}

export interface SecurityContext {
  isAuthenticated: boolean;
  user: {
    id: number;
    role: string;
    rut_usuario?: string;
    username?: string;
  } | null;
  tokenExpiry: number | null;
}

/**
 * Decodifica un token JWT (sin verificar firma)
 */
export function decodeJWT(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.error('Token JWT inválido: formato incorrecto');
      return null;
    }

    const payload = JSON.parse(atob(parts[1]));
    
    // Validar estructura básica del payload
    if (!payload.user_id || !payload.role) {
      console.error('Token JWT inválido: payload incompleto');
      return null;
    }

    return payload as JWTPayload;
  } catch (error) {
    console.error('Error al decodificar JWT:', error);
    return null;
  }
}

/**
 * Verifica si un token JWT está expirado
 */
export function isTokenExpired(token: string): boolean {
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) {
    return true; // Si no hay expiración, considerar expirado
  }

  const now = Math.floor(Date.now() / 1000);
  return payload.exp < now;
}

/**
 * Valida que el rol del token sea válido
 */
export function validateRole(role: string): boolean {
  const validRoles = ['ADMIN', 'EMPRESA', 'PARTICIPANTE', 'DESCONOCIDO'];
  return validRoles.includes(role);
}

/**
 * Obtiene el contexto de seguridad actual
 */
export function getSecurityContext(): SecurityContext {
  const accessToken = localStorage.getItem('accessToken');
  const refreshToken = localStorage.getItem('refreshToken');
  const rutUsuario = localStorage.getItem('rutUsuario');
  const username = localStorage.getItem('username');

  if (!accessToken) {
    return {
      isAuthenticated: false,
      user: null,
      tokenExpiry: null
    };
  }

  // Verificar si el token está expirado
  if (isTokenExpired(accessToken)) {
    console.warn('Token de acceso expirado');
    return {
      isAuthenticated: false,
      user: null,
      tokenExpiry: null
    };
  }

  // Decodificar y validar token
  const payload = decodeJWT(accessToken);
  if (!payload) {
    console.error('Token de acceso inválido');
    return {
      isAuthenticated: false,
      user: null,
      tokenExpiry: null
    };
  }

  // Validar rol
  if (!validateRole(payload.role)) {
    console.error('Rol inválido en token:', payload.role);
    return {
      isAuthenticated: false,
      user: null,
      tokenExpiry: null
    };
  }

  return {
    isAuthenticated: true,
    user: {
      id: payload.user_id,
      role: payload.role,
      rut_usuario: rutUsuario || undefined,
      username: username || undefined
    },
    tokenExpiry: payload.exp || null
  };
}

/**
 * Limpia tokens y datos de autenticación
 */
export function clearAuthData(): void {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('rutUsuario');
  localStorage.removeItem('username');
  
  // Log de seguridad
  console.log('Datos de autenticación limpiados por seguridad');
}

/**
 * Verifica si el usuario tiene permiso para acceder a una ruta
 */
export function hasPermission(requiredRole: string, userRole: string): boolean {
  const roleHierarchy = {
    'ADMIN': 3,
    'EMPRESA': 2,
    'PARTICIPANTE': 1,
    'DESCONOCIDO': 0
  };

  const userLevel = roleHierarchy[userRole as keyof typeof roleHierarchy] || 0;
  const requiredLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;

  return userLevel >= requiredLevel;
}

/**
 * Verifica si el token está por expirar (dentro de 5 minutos)
 */
export function isTokenExpiringSoon(token: string, minutesThreshold: number = 5): boolean {
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) {
    return true;
  }

  const now = Math.floor(Date.now() / 1000);
  const threshold = minutesThreshold * 60;
  
  return (payload.exp - now) < threshold;
}

/**
 * Almacena tokens de forma segura
 */
export function storeTokens(accessToken: string, refreshToken: string, userData: {
  rut_usuario: string;
  username: string;
}): void {
  // Validar tokens antes de almacenar
  const accessPayload = decodeJWT(accessToken);
  const refreshPayload = decodeJWT(refreshToken);

  if (!accessPayload || !refreshPayload) {
    throw new Error('Tokens inválidos');
  }

  if (!validateRole(accessPayload.role)) {
    throw new Error('Rol inválido en token');
  }

  // Almacenar tokens
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
  localStorage.setItem('rutUsuario', userData.rut_usuario);
  localStorage.setItem('username', userData.username);

  console.log('Tokens almacenados de forma segura');
}
