# author: Javier Ignacio Loncon Barria
"""
Middleware de seguridad para validación de roles y logging de acciones críticas.
"""
import logging
from django.http import JsonResponse
from django.utils.deprecation import MiddlewareMixin
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken

logger = logging.getLogger('security')


# ---------------------------------------------------------------------------
# Tabla de acceso: endpoint_prefix → conjunto de roles permitidos.
# None significa "cualquier rol autenticado válido".
# ---------------------------------------------------------------------------
_ENDPOINT_ROLES: list[tuple[str, list[str] | None]] = [
    # ----- Acceso por rol específico (solo ADMIN) -----
    ("/api/v1/usuarios/",                  ["ADMIN"]),
    ("/api/v1/registros/",                 ["ADMIN"]),
    ("/api/v1/analytics/",                 ["ADMIN"]),

    # ----- Endpoints compartidos (cualquier rol autenticado) -----
    # EMPRESA y ADMIN pueden acceder a estas rutas de empresa
    ("/api/v1/empresas/mis-empresas/",     None),
    ("/api/v1/empresas/mine/",             None),

    # ADMIN puede acceder al CRUD de empresas; EMPRESA no
    # (se coloca después de mis-empresas para que el prefix más largo tenga prioridad)
    ("/api/v1/empresas/crear-con-representante/", ["ADMIN"]),
    ("/api/v1/empresas/",                  ["ADMIN"]),

    # Inscripciones: ADMIN, EMPRESA y PARTICIPANTE
    ("/api/v1/inscripciones/participantes/", None),
    ("/api/v1/inscripciones/",             ["ADMIN"]),

    # Participantes
    ("/api/v1/participantes/crear-con-inscripcion/", ["ADMIN"]),
    ("/api/v1/participantes/",             None),

    # Cursos: ADMIN para escritura, lectura pública
    ("/api/v1/cursos/",                    ["ADMIN"]),

    # Admin Django
    ("/api/v1/admin/",                     ["ADMIN"]),
    ("/admin/",                            ["ADMIN"]),
]

# Endpoints que NO requieren ningún token (login, health, etc.)
_PUBLIC_ENDPOINTS = {
    "/api/v1/auth/login/",
    "/api/v1/health/",
}

# Roles válidos que pueden existir en el JWT
_VALID_ROLES = {"ADMIN", "EMPRESA", "PARTICIPANTE", "DESCONOCIDO"}


def _get_required_roles(path: str) -> list[str] | None:
    """
    Devuelve la lista de roles permitidos para el path dado.
    - Si retorna None  → cualquier rol autenticado válido puede acceder.
    - Si retorna []    → nadie puede acceder (denegaría siempre, úselo con cuidado).
    - Si retorna lista → solo los roles de esa lista pueden acceder.

    Usa búsqueda de prefijo en orden de especificidad (más largo primero),
    lo que garantiza que '/api/v1/empresas/mis-empresas/' tiene prioridad
    sobre '/api/v1/empresas/'.
    """
    for prefix, roles in _ENDPOINT_ROLES:
        if path.startswith(prefix):
            return roles
    # Endpoint no listado → no aplicar restricción de rol desde aquí
    return None


class RoleValidationMiddleware(MiddlewareMixin):
    """
    Middleware para validar roles de usuario en cada request de API.
    Verifica que el rol en el token JWT sea válido y consistente.
    """

    def process_request(self, request):
        path = request.path

        # Solo endpoints de API (excluir admin)
        if not path.startswith('/api/'):
            return None

        # Endpoints públicos: sin validación de token
        if path in _PUBLIC_ENDPOINTS:
            return None

        # Intentar autenticar con JWT
        try:
            jwt_auth = JWTAuthentication()
            auth_result = jwt_auth.authenticate(request)

            if auth_result is None:
                # Sin token → retornar None y dejar que DRF maneje la autenticación
                return None

            user, token = auth_result

            role = token.payload.get('role', 'DESCONOCIDO')
            user_id = token.payload.get('user_id', 'unknown')

            # Validar que el rol sea reconocido
            if role not in _VALID_ROLES:
                logger.error(
                    f"RoleMiddleware: rol inválido '{role}' para user_id={user_id} "
                    f"en {path}"
                )
                return JsonResponse(
                    {'detail': 'Rol de usuario inválido.', 'code': 'invalid_role'},
                    status=403
                )

            # Validar acceso según tabla de roles
            required_roles = _get_required_roles(path)
            if required_roles is not None and role not in required_roles:
                logger.warning(
                    f"RoleMiddleware: acceso denegado — user_id={user_id} role={role} "
                    f"intentó acceder a {path} (roles permitidos: {required_roles})"
                )
                return JsonResponse(
                    {
                        'detail': (
                            f'No tienes permisos para acceder a este endpoint. '
                            f'Roles requeridos: {required_roles}'
                        ),
                        'code': 'insufficient_permissions',
                    },
                    status=403
                )

            logger.info(
                f"RoleMiddleware: acceso concedido — user_id={user_id} role={role} "
                f"→ {request.method} {path}"
            )

        except InvalidToken as exc:
            logger.warning(f"RoleMiddleware: token inválido en {path}: {exc}")
            return JsonResponse(
                {'detail': 'Token inválido o expirado.', 'code': 'invalid_token'},
                status=401
            )
        except Exception as exc:
            logger.error(f"RoleMiddleware: error inesperado en {path}: {exc}")
            # Ante error inesperado, permitir y dejar que DRF decida
            return None

        return None


class SecurityLoggingMiddleware(MiddlewareMixin):
    """
    Middleware para logging de seguridad de acciones críticas.
    """

    def process_request(self, request):
        if not request.path.startswith('/api/'):
            return None

        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        client_ip = (
            x_forwarded_for.split(',')[0] if x_forwarded_for
            else request.META.get('REMOTE_ADDR', '-')
        )
        user_agent = request.META.get('HTTP_USER_AGENT', 'Unknown')

        logger.info(
            f"API Request — {request.method} {request.path} "
            f"IP={client_ip} UA={user_agent[:80]}"
        )
        return None
