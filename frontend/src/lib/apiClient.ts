// author: Javier Ignacio Loncon Barria
import { API_BASE_URL } from "./apiConfig";
import { getAuthHeaders } from "./utils";
import { fetchWithRateLimit } from "./rateLimiter";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface ApiRequestOptions {
  method?: HttpMethod;
  body?: BodyInit | null;
  withJson?: boolean;
  signal?: AbortSignal;
  skipAuth?: boolean;
  _isRetry?: boolean;  // Flag interno para evitar loops infinitos
}

/**
 * Intenta refrescar el access token usando el refresh token.
 * Retorna el nuevo access token si tiene éxito, null si falla.
 */
const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = localStorage.getItem("refreshToken");
  
  if (!refreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!response.ok) {
      // Refresh token inválido o expirado
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      return null;
    }

    const data = await response.json();
    
    if (data.access) {
      localStorage.setItem("accessToken", data.access);
      
      // Si el backend rota el refresh token, guardarlo también
      if (data.refresh) {
        localStorage.setItem("refreshToken", data.refresh);
      }
      
      return data.access;
    }

    return null;
  } catch (error) {
    console.error("Error al refrescar token:", error);
    return null;
  }
};

/**
 * Limpia parámetros duplicados en URLs (ej: ?page=2&_t=123&_t=456)
 */
const cleanUrlParams = (path: string): string => {
  const url = new URL(path, API_BASE_URL);
  const params = new URLSearchParams(url.search);
  
  // Eliminar duplicados manteniando solo el último valor
  const uniqueParams = new Map<string, string>();
  params.forEach((value, key) => {
    uniqueParams.set(key, value);
  });
  
  // Reconstruir URL con parámetros únicos
  const cleanParams = new URLSearchParams();
  uniqueParams.forEach((value, key) => {
    cleanParams.set(key, value);
  });
  
  const cleanPath = url.pathname + (cleanParams.toString() ? `?${cleanParams.toString()}` : '');
  return cleanPath;
};

/**
 * Cliente API con auto-refresh de tokens.
 * Si recibe 401, intenta refrescar el token automáticamente y reintentar la petición.
 */
export const apiRequest = async (
  path: string,
  {
    method = "GET",
    body = null,
    withJson = false,
    signal,
    skipAuth = false,
    _isRetry = false,
  }: ApiRequestOptions = {}
): Promise<Response> => {
  const headers = skipAuth ? getAuthHeaders(false) : getAuthHeaders(withJson);
  if (skipAuth && withJson) {
    headers["Content-Type"] = "application/json";
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  
  // Limpiar parámetros duplicados
  const cleanPath = cleanUrlParams(normalizedPath);

  const response = await fetchWithRateLimit(`${API_BASE_URL}${cleanPath}`, {
    method,
    headers,
    body,
    signal,
  });

  // Si recibimos 401 y no es un retry, intentar refrescar el token
  if (response.status === 401 && !_isRetry && !skipAuth) {
    const newAccessToken = await refreshAccessToken();
    
    if (newAccessToken) {
      // Reintentar request con nuevo token
      return apiRequest(path, {
        method,
        body,
        withJson,
        signal,
        skipAuth,
        _isRetry: true,  // Marcar como retry para evitar loops
      });
    } else {
      // No se pudo refrescar, redirigir al login
      window.location.href = "/";
    }
  }

  return response;
};
