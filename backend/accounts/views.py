# author: Javier Ignacio Loncon Barria
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db import connection
from django.db.models import Value
from django.db.models.functions import Replace
from django.db.utils import ProgrammingError
import logging
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import RutLoginSerializer
from .utils import normalize_rut
from users.models import LegacyUsuario

logger = logging.getLogger(__name__)

ROLE_MAP = {
    "Administrador": "ADMIN",
    "Cliente": "EMPRESA",
    "Participante": "PARTICIPANTE",
}


class RutLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_scope = "auth-login"

    def post(self, request, *args, **kwargs):
        serializer = RutLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        rut = serializer.validated_data["rut_usuario"]
        password = serializer.validated_data["password"]

        normalized_rut = normalize_rut(rut)
        rut_digits = normalized_rut.replace("-", "")

        # Obtener IP del cliente
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            client_ip = x_forwarded_for.split(',')[0]
        else:
            client_ip = request.META.get('REMOTE_ADDR')

        logger.info(
            "auth.login.attempt rut=%s ip=%s",
            normalized_rut,
            client_ip,
        )

        legacy_user = None
        try:
            # Evitar tocar la tabla legacy `usuario` si aún no existe (por ejemplo en tests),
            # para no dejar la conexión en estado de transacción abortada.
            table_names = connection.introspection.table_names()
            if LegacyUsuario._meta.db_table in table_names:
                legacy_user = (
                    LegacyUsuario.objects.annotate(
                        rut_digits_db=Replace(
                            Replace("rut_usuario", Value("."), Value("")),
                            Value("-"),
                            Value(""),
                        )
                    )
                    .select_related("tipo_usuario")
                    .filter(rut_digits_db=rut_digits)
                    .first()
                )
        except ProgrammingError:
            # Si la tabla legacy `usuario` no está disponible por cualquier motivo,
            # continuamos como si no existiera usuario legacy.
            legacy_user = None

        logger.info(
            "auth.login.legacy_lookup rut=%s found=%s",
            normalized_rut,
            bool(legacy_user),
        )

        # 1) Camino preferente: autenticar contra usuarios Django (password hasheada)
        django_user = authenticate(
            request=request,
            username=normalized_rut,
            password=password,
        )
        if django_user is not None:
            logger.info("auth.login.django_success rut=%s", normalized_rut)

            # Rol preferente desde tabla legacy si existe; si no, usar flags Django
            role_code = "DESCONOCIDO"
            if legacy_user and getattr(legacy_user, "tipo_usuario", None):
                role_name = legacy_user.tipo_usuario.nombre_tipo_usuario
                role_code = ROLE_MAP.get(role_name, "DESCONOCIDO")
            elif django_user.is_staff or django_user.is_superuser:
                role_code = "ADMIN"

            refresh = RefreshToken.for_user(django_user)
            # Minimizar datos en tokens JWT - solo información esencial
            refresh["user_id"] = django_user.id  # ID numérico en lugar de RUT
            refresh["role"] = role_code
            refresh["rut_usuario"] = normalized_rut  # Agregar RUT al token

            access_token = refresh.access_token
            access_token["user_id"] = django_user.id
            access_token["role"] = role_code
            access_token["rut_usuario"] = normalized_rut  # Agregar RUT al token

            return Response(
                {
                    "access": str(access_token),
                    "refresh": str(refresh),
                    "rut_usuario": normalized_rut,  # En respuesta, no en token
                    "username": django_user.get_username(),
                    "role": role_code,
                },
                status=status.HTTP_200_OK,
            )

        # 2) Fallback temporal: usuario legacy en tabla `usuario` (soporta hash y plain text)
        if legacy_user and legacy_user.check_password(password):
            logger.info("auth.login.legacy_success rut=%s", normalized_rut)
            
            # Migración automática: si la contraseña no está hasheada, hashearla ahora
            if not legacy_user.is_password_hashed():
                logger.info("auth.login.migrating_password rut=%s", normalized_rut)
                legacy_user.set_password(password)
                legacy_user.save()
            
            django_user, created = User.objects.get_or_create(
                username=normalized_rut,
                defaults={
                    "first_name": legacy_user.nombres,
                    "last_name": legacy_user.apellidos,
                    "email": legacy_user.correo or "",
                    "is_active": True,
                },
            )

            if created or not django_user.has_usable_password():
                django_user.set_password(password)
                django_user.save()

            # Despues de sincronizar contraseña, autenticar nuevamente contra Django
            django_user = authenticate(
                request=request,
                username=normalized_rut,
                password=password,
            )
            if django_user is None:
                logger.error(
                    "auth.login.legacy_fallback_auth_failed rut=%s", normalized_rut
                )
                return Response(
                    {"detail": "RUT o contraseña incorrectos."},
                    status=status.HTTP_401_UNAUTHORIZED,
                )

            role_name = legacy_user.tipo_usuario.nombre_tipo_usuario
            role_code = ROLE_MAP.get(role_name, "DESCONOCIDO")

            refresh = RefreshToken.for_user(django_user)
            # Minimizar datos en tokens JWT - solo información esencial
            refresh["user_id"] = django_user.id  # ID numérico en lugar de RUT
            refresh["role"] = role_code
            refresh["rut_usuario"] = normalized_rut  # Agregar RUT al token

            access_token = refresh.access_token
            access_token["user_id"] = django_user.id
            access_token["role"] = role_code
            access_token["rut_usuario"] = normalized_rut  # Agregar RUT al token

            return Response(
                {
                    "access": str(access_token),
                    "refresh": str(refresh),
                    "rut_usuario": normalized_rut,  # En respuesta, no en token
                    "username": django_user.get_username(),
                    "role": role_code,
                },
                status=status.HTTP_200_OK,
            )

        # Si no hay usuario legacy válido ni usuario Django, error de credenciales
        logger.warning(
            "auth.login.failed rut=%s legacy_found=%s",
            normalized_rut,
            bool(legacy_user),
        )
        return Response(
            {"detail": "RUT o contraseña incorrectos."},
            status=status.HTTP_401_UNAUTHORIZED,
        )
