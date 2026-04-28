from rest_framework import permissions


class IsAdminOrReadOnly(permissions.BasePermission):
    """Permite lectura a cualquier usuario autenticado y solo escritura a rol ADMIN."""

    def has_permission(self, request, view):
        # Siempre requerimos usuario autenticado
        user = getattr(request, "user", None)
        if not getattr(user, "is_authenticated", False):
            return False

        # Métodos seguros (GET, HEAD, OPTIONS) permitidos para cualquier usuario autenticado
        if request.method in permissions.SAFE_METHODS:
            return True

        # Para métodos de escritura, validamos que el claim `role` del JWT sea ADMIN
        token = getattr(request, "auth", None)
        role = None

        # En SimpleJWT, `request.auth` suele ser un token que implementa `.get()`
        if token is not None and hasattr(token, "get"):
            role = token.get("role", None)

        return role == "ADMIN"


class IsAdmin(permissions.BasePermission):
    """Permite acceso completo solo a usuarios con rol ADMIN en el JWT."""

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        if not getattr(user, "is_authenticated", False):
            return False

        token = getattr(request, "auth", None)
        role = None

        if token is not None and hasattr(token, "get"):
            role = token.get("role", None)

        return role == "ADMIN"
