from django.http import Http404
from django.db.models import Q
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
# author: Javier Ignacio Loncon Barria
from rest_framework.views import APIView

from sgc_backend.pagination import StandardResultsSetPagination
from accounts.permissions import IsAdmin

from .models import LegacyUsuario, LegacyTipoUsuario
from .serializers import LegacyUsuarioSerializer


class LegacyParticipanteListView(APIView):
    """Vista para listar solo participantes (usuarios con id_tipo_usuario=3)."""
    permission_classes = [IsAuthenticated]
    throttle_scope = "data-read"

    def get(self, request, *args, **kwargs):
        # Filtrar solo participantes (tipo_usuario = 3)
        participantes = LegacyUsuario.objects.filter(
            tipo_usuario__id_tipo_usuario=3
        ).select_related("tipo_usuario")

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(participantes, request, view=self)

        serializer = LegacyUsuarioSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class LegacyUsuarioListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "user-create"

    def get(self, request, *args, **kwargs):
        queryset = LegacyUsuario.objects.select_related("tipo_usuario").all()

        tipo_param = request.query_params.get("id_tipo_usuario")
        if tipo_param is not None:
            try:
                tipo_id = int(tipo_param)
            except ValueError:
                return Response(
                    {"detail": "id_tipo_usuario debe ser un entero válido."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            queryset = queryset.filter(tipo_usuario__id_tipo_usuario=tipo_id)

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        serializer = LegacyUsuarioSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request, *args, **kwargs):
        import logging
        from django.db import connection, transaction
        logger = logging.getLogger(__name__)
        
        try:
            # Log request data para debugging
            logger.info(f"POST /usuarios/ - Request data: {request.data}")
            logger.info(f"POST /usuarios/ - tipo_usuario received: {request.data.get('id_tipo_usuario')} (type: {type(request.data.get('id_tipo_usuario'))})")
            
            # Validar datos manualmente
            rut_usuario = request.data.get('rut_usuario')
            contrasena = request.data.get('contrasena')
            nombres = request.data.get('nombres')
            apellidos = request.data.get('apellidos')
            telefono = request.data.get('telefono', '')
            correo = request.data.get('correo', '')
            id_tipo_usuario = request.data.get('id_tipo_usuario')
            
            # DEBUG: Print para ver qué datos recibimos
            print(f"DEBUG POST /usuarios/ - Request data: {request.data}")
            print(f"DEBUG POST /usuarios/ - tipo_usuario: {id_tipo_usuario} (type: {type(id_tipo_usuario)})")
            
            errors = {}
            
            if not rut_usuario:
                errors['rut_usuario'] = 'Este campo es requerido.'
            if not contrasena:
                errors['contrasena'] = 'Este campo es requerido.'
            if not nombres:
                errors['nombres'] = 'Este campo es requerido.'
            if not apellidos:
                errors['apellidos'] = 'Este campo es requerido.'
            if not id_tipo_usuario:
                errors['tipo_usuario'] = 'Este campo es requerido.'
            
            # Verificar que el tipo de usuario exista
            if id_tipo_usuario:
                from .models import LegacyTipoUsuario
                if not LegacyTipoUsuario.objects.filter(id_tipo_usuario=id_tipo_usuario).exists():
                    errors['tipo_usuario'] = 'El tipo de usuario especificado no existe.'
            
            # Verificar si el usuario ya existe
            with connection.cursor() as cursor:
                cursor.execute("SELECT rut_usuario FROM usuario WHERE rut_usuario = %s", [rut_usuario])
                if cursor.fetchone():
                    errors['rut_usuario'] = ['Ya existe legacy usuario con este rut usuario.']
            
            if errors:
                logger.error(f"POST /usuarios/ - Validation errors: {errors}")
                return Response(errors, status=status.HTTP_400_BAD_REQUEST)
            
            with transaction.atomic():
                # Usar RAW SQL para insertar directamente en la tabla
                with connection.cursor() as cursor:
                    cursor.execute("""
                        INSERT INTO usuario (rut_usuario, contrasena, nombres, apellidos, telefono, correo, id_tipo_usuario)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """, [rut_usuario, contrasena, nombres, apellidos, telefono, correo, id_tipo_usuario])
                
                logger.info(f"POST /usuarios/ - Usuario creado: {rut_usuario}")
                
                # Retornar los datos creados
                return Response({
                    'rut_usuario': rut_usuario,
                    'nombres': nombres,
                    'apellidos': apellidos,
                    'telefono': telefono,
                    'correo': correo,
                    'tipo_usuario': id_tipo_usuario
                }, status=status.HTTP_201_CREATED)
                
        except Exception as e:
            # Capturar cualquier excepción no manejada
            logger.exception(f"POST /usuarios/ - Error inesperado: {str(e)}")
            return Response(
                {"detail": f"Error interno del servidor: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class LegacyUsuarioDetailView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "data-write"

    def get_object(self, rut_usuario: str) -> LegacyUsuario:
        try:
            return LegacyUsuario.objects.select_related("tipo_usuario").get(
                rut_usuario=rut_usuario
            )
        except LegacyUsuario.DoesNotExist as exc:
            raise Http404 from exc

    def get(self, request, rut_usuario: str, *args, **kwargs):
        usuario = self.get_object(rut_usuario)
        serializer = LegacyUsuarioSerializer(usuario)
        return Response(serializer.data)

    def patch(self, request, rut_usuario: str, *args, **kwargs):
        usuario = self.get_object(rut_usuario)
        serializer = LegacyUsuarioSerializer(usuario, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, rut_usuario: str, *args, **kwargs):
        usuario = self.get_object(rut_usuario)
        usuario.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
