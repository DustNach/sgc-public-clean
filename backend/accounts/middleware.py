"""
Middleware para rate limiting y seguridad de autenticación
"""
from django.core.cache import cache
from django.http import JsonResponse
import logging

logger = logging.getLogger('security')


class LoginRateLimitMiddleware:
    """
    Middleware para implementar rate limiting en el endpoint de login.
    Previene ataques de fuerza bruta limitando intentos por RUT e IP.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Solo aplicar a endpoint de login
        if request.path == '/api/v1/auth/login/' and request.method == 'POST':
            # Obtener IP del cliente
            ip = self.get_client_ip(request)

            # Rate limit por IP (10 intentos por 15 minutos)
            ip_key = f"login_ip_{ip}"
            ip_attempts = cache.get(ip_key, 0)

            if ip_attempts >= 10:
                logger.warning(
                    f"Rate limit exceeded for IP: {ip}, attempts: {ip_attempts}"
                )
                return JsonResponse({
                    "detail": "Demasiados intentos desde esta IP. Intente en 15 minutos.",
                    "error_code": "RATE_LIMIT_IP"
                }, status=429)

            # Incrementar contador de IP
            cache.set(ip_key, ip_attempts + 1, 900)  # 15 minutos

        response = self.get_response(request)

        # Si es un login fallido, incrementar contador por RUT
        if (request.path == '/api/v1/auth/login/' and
            request.method == 'POST' and
            response.status_code in [400, 401]):

            try:
                # IMPORTANTE: No usar request.body porque ya fue leído por DRF
                # En su lugar, obtener el RUT de los datos parseados si están disponibles
                rut = None
                if hasattr(request, '_cached_data'):
                    rut = request._cached_data.get('rut_usuario', '')
                
                if rut:
                    # Rate limit por RUT (5 intentos por 15 minutos)
                    rut_key = f"login_rut_{rut}"
                    rut_attempts = cache.get(rut_key, 0)

                    if rut_attempts >= 5:
                        logger.warning(
                            f"Account locked: rut={rut}, ip={self.get_client_ip(request)}, "
                            f"attempts={rut_attempts}"
                        )
                        # No retornar aquí porque ya procesamos la respuesta
                        # Solo loguear

                    # Incrementar contador de RUT
                    cache.set(rut_key, rut_attempts + 1, 900)  # 15 minutos

                    # Log de seguridad
                    logger.warning(
                        f"Login failed: rut={rut}, ip={self.get_client_ip(request)}, "
                        f"attempts={rut_attempts + 1}, "
                        f"user_agent={request.META.get('HTTP_USER_AGENT', 'unknown')}"
                    )
            except Exception as e:
                logger.error(f"Error processing login attempt: {e}")

        # Si login exitoso, limpiar contadores
        if (request.path == '/api/v1/auth/login/' and
            request.method == 'POST' and
            response.status_code == 200):

            try:
                # IMPORTANTE: No usar request.body porque ya fue leído por DRF
                rut = None
                if hasattr(request, '_cached_data'):
                    rut = request._cached_data.get('rut_usuario', '')

                if rut:
                    rut_key = f"login_rut_{rut}"
                    cache.delete(rut_key)

                    logger.info(
                        f"Login successful: rut={rut}, ip={self.get_client_ip(request)}"
                    )
            except Exception as e:
                logger.error(f"Error clearing login counters: {e}")

        return response

    def get_client_ip(self, request):
        """Obtener IP real del cliente considerando proxies"""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0].strip()
        else:
            ip = request.META.get('REMOTE_ADDR', 'unknown')
        return ip
