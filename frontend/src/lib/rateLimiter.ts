// author: Javier Ignacio Loncon Barria
/**
 * Rate limiting para llamadas API desde el frontend
 * Previene abusos y ataques de fuerza bruta desde el cliente
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
  lastAttempt: number;
}

class RateLimiter {
  private static instance: RateLimiter;
  private limits: Map<string, RateLimitEntry> = new Map();
  private readonly defaultLimits = {
    // Límites por endpoint (llamadas por minuto)
    '/api/v1/auth/login/': { maxCalls: 5, windowMs: 60000 },      // 5 llamadas/minuto
    '/api/v1/auth/refresh/': { maxCalls: 10, windowMs: 60000 },    // 10 llamadas/minuto
    '/api/v1/usuarios/': { maxCalls: 20, windowMs: 60000 },        // 20 llamadas/minuto
    '/api/v1/empresas/': { maxCalls: 15, windowMs: 60000 },        // 15 llamadas/minuto
    '/api/v1/cursos/': { maxCalls: 50, windowMs: 60000 },         // 50 llamadas/minuto
    'default': { maxCalls: 100, windowMs: 60000 },                // 100 llamadas/minuto
  };

  static getInstance(): RateLimiter {
    if (!RateLimiter.instance) {
      RateLimiter.instance = new RateLimiter();
    }
    return RateLimiter.instance;
  }

  /**
   * Verifica si una llamada está permitida según el rate limiting
   */
  isAllowed(endpoint: string): { allowed: boolean; waitTime?: number } {
    const now = Date.now();
    const key = this.getKey(endpoint);
    const limit = this.getLimit(endpoint);
    const entry = this.limits.get(key);

    if (!entry || now > entry.resetTime) {
      // Primera llamada o ventana reseteada
      this.limits.set(key, {
        count: 1,
        resetTime: now + limit.windowMs,
        lastAttempt: now
      });
      return { allowed: true };
    }

    if (entry.count >= limit.maxCalls) {
      const waitTime = entry.resetTime - now;
      return { allowed: false, waitTime };
    }

    // Incrementar contador
    entry.count++;
    entry.lastAttempt = now;
    return { allowed: true };
  }

  /**
   * Obtiene la clave para el rate limiting
   */
  private getKey(endpoint: string): string {
    // Usar el path base como clave
    const path = endpoint.split('?')[0];
    return path;
  }

  /**
   * Obtiene el límite configurado para un endpoint
   */
  private getLimit(endpoint: string): { maxCalls: number; windowMs: number } {
    const path = endpoint.split('?')[0];
    
    // Buscar límite específico
    for (const [key, limit] of Object.entries(this.defaultLimits)) {
      if (key !== 'default' && path.startsWith(key)) {
        return limit;
      }
    }
    
    return this.defaultLimits.default;
  }

  /**
   * Limpia entradas expiradas
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.limits.entries()) {
      if (now > entry.resetTime) {
        this.limits.delete(key);
      }
    }
  }

  /**
   * Obtiene estadísticas de rate limiting
   */
  getStats(): { [key: string]: { count: number; resetTime: number; remaining: number } } {
    const now = Date.now();
    const stats: { [key: string]: { count: number; resetTime: number; remaining: number } } = {};
    
    for (const [key, entry] of this.limits.entries()) {
      const limit = this.getLimit(key);
      const remaining = Math.max(0, limit.maxCalls - entry.count);
      
      stats[key] = {
        count: entry.count,
        resetTime: entry.resetTime,
        remaining
      };
    }
    
    return stats;
  }
}

// Singleton instance
const rateLimiter = RateLimiter.getInstance();

// Limpiar entradas expiradas cada minuto
setInterval(() => rateLimiter.cleanup(), 60000);

/**
 * Wrapper para fetch con rate limiting
 */
export async function fetchWithRateLimit(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const check = rateLimiter.isAllowed(url);
  
  if (!check.allowed) {
    const waitTime = Math.ceil((check.waitTime || 0) / 1000);
    throw new Error(
      `Rate limit exceeded. Please wait ${waitTime} seconds before trying again.`
    );
  }

  // Log de seguridad para rate limiting
  if ((import.meta as any).env?.DEV) {
    console.log(`[RateLimit] Allowed: ${url}`);
  }

  return fetch(url, options);
}

/**
 * Hook de React para rate limiting
 */
export function useRateLimit() {
  const checkRateLimit = (endpoint: string) => {
    return rateLimiter.isAllowed(endpoint);
  };

  const getRateLimitStats = () => {
    return rateLimiter.getStats();
  };

  return {
    checkRateLimit,
    getRateLimitStats
  };
}

export default rateLimiter;
