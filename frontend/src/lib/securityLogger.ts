// author: Javier Ignacio Loncon Barria
/**
 * Sistema de logging de seguridad para el frontend
 * Registra eventos de seguridad para auditoría y monitoreo
 */

export enum SecurityLogLevel {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  CRITICAL = 'CRITICAL'
}

export interface SecurityLogEntry {
  timestamp: string;
  level: SecurityLogLevel;
  event: string;
  details?: any;
  userId?: number;
  sessionId?: string;
  userAgent?: string;
  ip?: string;
}

class SecurityLogger {
  private static instance: SecurityLogger;
  private logs: SecurityLogEntry[] = [];
  private maxLogs = 1000; // Máximo de logs en memoria
  private sessionId: string;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.setupGlobalHandlers();
  }

  static getInstance(): SecurityLogger {
    if (!SecurityLogger.instance) {
      SecurityLogger.instance = new SecurityLogger();
    }
    return SecurityLogger.instance;
  }

  /**
   * Genera un ID de sesión único
   */
  private generateSessionId(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Configura handlers globales para capturar eventos de seguridad
   */
  private setupGlobalHandlers(): void {
    // Capturar errores de JavaScript
    window.addEventListener('error', (event) => {
      this.error('JavaScript Error', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack
      });
    });

    // Capturar promesas rechazadas no manejadas
    window.addEventListener('unhandledrejection', (event) => {
      this.error('Unhandled Promise Rejection', {
        reason: event.reason,
        stack: event.reason?.stack
      });
    });

    // Capturar intentos de acceso a localStorage bloqueados
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = (key: string, value: string) => {
      try {
        originalSetItem.call(localStorage, key, value);
        if (key.includes('token') || key.includes('auth')) {
          this.info('Auth data stored', { key: key.replace(/token/i, '***') });
        }
      } catch (error) {
        this.warning('localStorage access denied', { key, error: (error as Error).message });
      }
    };

    // Capturar intentos de acceso a cookies
    this.monitorCookieAccess();
  }

  /**
   * Monitorea acceso a cookies
   */
  private monitorCookieAccess(): void {
    // Sobrescribir document.cookie para monitorear acceso
    const originalCookieDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie') ||
                                 Object.getOwnPropertyDescriptor(HTMLDocument.prototype, 'cookie');

    if (originalCookieDescriptor) {
      Object.defineProperty(document, 'cookie', {
        get: function() {
          return originalCookieDescriptor.get?.call(document) || '';
        },
        set: function(value: string) {
          if (value.includes('token') || value.includes('auth')) {
            SecurityLogger.getInstance().info('Cookie set', { 
              type: value.includes('token') ? 'auth' : 'other',
              secure: value.includes('Secure')
            });
          }
          return originalCookieDescriptor.set?.call(document, value) || '';
        }
      });
    }
  }

  /**
   * Registra un evento de seguridad
   */
  private log(level: SecurityLogLevel, event: string, details?: any): void {
    const entry: SecurityLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      event,
      details,
      sessionId: this.sessionId,
      userAgent: navigator.userAgent.substring(0, 200),
      ip: this.getClientIP()
    };

    // Agregar userId si está disponible
    try {
      const token = localStorage.getItem('accessToken');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        entry.userId = payload.user_id;
      }
    } catch (error) {
      // No se puede obtener userId, continuar sin él
    }

    this.logs.push(entry);
    this.maintainLogSize();
    this.outputToConsole(entry);
  }

  /**
   * Mantiene el tamaño máximo de logs
   */
  private maintainLogSize(): void {
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
  }

  /**
   * Output a consola (solo en desarrollo)
   */
  private outputToConsole(entry: SecurityLogEntry): void {
    if ((import.meta as any).env?.DEV) {
      const message = `[Security ${entry.level}] ${entry.event}`;
      const details = { ...entry, timestamp: undefined };
      
      switch (entry.level) {
        case SecurityLogLevel.INFO:
          console.info(message, details);
          break;
        case SecurityLogLevel.WARNING:
          console.warn(message, details);
          break;
        case SecurityLogLevel.ERROR:
        case SecurityLogLevel.CRITICAL:
          console.error(message, details);
          break;
      }
    }
  }

  /**
   * Obtiene IP del cliente (limitado por seguridad del navegador)
   */
  private getClientIP(): string {
    // En producción, esto debería obtenerse del backend
    return 'client-side-only';
  }

  /**
   * Métodos públicos para logging
   */
  info(event: string, details?: any): void {
    this.log(SecurityLogLevel.INFO, event, details);
  }

  warning(event: string, details?: any): void {
    this.log(SecurityLogLevel.WARNING, event, details);
  }

  error(event: string, details?: any): void {
    this.log(SecurityLogLevel.ERROR, event, details);
  }

  critical(event: string, details?: any): void {
    this.log(SecurityLogLevel.CRITICAL, event, details);
  }

  /**
   * Registra eventos de autenticación
   */
  logAuth(action: 'login' | 'logout' | 'refresh' | 'failed', details?: any): void {
    const event = `Auth ${action}`;
    this.info(event, details);
  }

  /**
   * Registra eventos de validación
   */
  logValidation(field: string, result: 'success' | 'failed', details?: any): void {
    const event = `Validation ${field} ${result}`;
    if (result === 'failed') {
      this.warning(event, details);
    } else {
      this.info(event, details);
    }
  }

  /**
   * Registra eventos de rate limiting
   */
  logRateLimit(endpoint: string, action: 'blocked' | 'allowed', details?: any): void {
    const event = `Rate limit ${action} for ${endpoint}`;
    if (action === 'blocked') {
      this.warning(event, details);
    } else {
      this.info(event, details);
    }
  }

  /**
   * Registra eventos de seguridad de tokens
   */
  logToken(action: 'stored' | 'cleared' | 'expired' | 'invalid', details?: any): void {
    const event = `Token ${action}`;
    if (action === 'invalid' || action === 'expired') {
      this.warning(event, details);
    } else {
      this.info(event, details);
    }
  }

  /**
   * Obtiene logs filtrados
   */
  getLogs(level?: SecurityLogLevel, limit?: number): SecurityLogEntry[] {
    let filtered = this.logs;
    
    if (level) {
      filtered = filtered.filter(log => log.level === level);
    }
    
    if (limit) {
      filtered = filtered.slice(-limit);
    }
    
    return filtered;
  }

  /**
   * Exporta logs para análisis
   */
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  /**
   * Limpia todos los logs
   */
  clearLogs(): void {
    this.logs = [];
    this.info('Logs cleared', { sessionId: this.sessionId });
  }
}

// Singleton instance
export const securityLogger = SecurityLogger.getInstance();

// Exportar funciones de conveniencia
export const logSecurity = {
  info: (event: string, details?: any) => securityLogger.info(event, details),
  warning: (event: string, details?: any) => securityLogger.warning(event, details),
  error: (event: string, details?: any) => securityLogger.error(event, details),
  critical: (event: string, details?: any) => securityLogger.critical(event, details),
  auth: (action: 'login' | 'logout' | 'refresh' | 'failed', details?: any) => 
    securityLogger.logAuth(action, details),
  validation: (field: string, result: 'success' | 'failed', details?: any) => 
    securityLogger.logValidation(field, result, details),
  rateLimit: (endpoint: string, action: 'blocked' | 'allowed', details?: any) => 
    securityLogger.logRateLimit(endpoint, action, details),
  token: (action: 'stored' | 'cleared' | 'expired' | 'invalid', details?: any) => 
    securityLogger.logToken(action, details)
};

export default securityLogger;
