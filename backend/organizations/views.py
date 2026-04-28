from django.http import Http404
from django.db import transaction
from django.db.models import Value
from django.db.models.functions import Replace, Upper
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
# author: Javier Ignacio Loncon Barria
from rest_framework.views import APIView

from sgc_backend.pagination import StandardResultsSetPagination
from accounts.permissions import IsAdminOrReadOnly, IsAdmin
from users.models import LegacyUsuario, LegacyTipoUsuario
from users.serializers import LegacyUsuarioSerializer

from .models import LegacyEmpresa
from .serializers import LegacyEmpresaSerializer


class LegacyEmpresaMineListView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_scope = "data-read"

    def get(self, request, *args, **kwargs):
        token = getattr(request, "auth", None)
        role = None
        rut_claim = None

        if token is not None and hasattr(token, "get"):
            role = token.get("role", None)
            rut_claim = token.get("rut_usuario", None)

        if role == "ADMIN":
            queryset = LegacyEmpresa.objects.all()
        elif role == "EMPRESA" and rut_claim:
            rut_digits = rut_claim.replace(".", "").replace("-", "").upper()

            queryset = LegacyEmpresa.objects.annotate(
                rut_rep_digits_db=Upper(
                    Replace(
                        Replace("rut_usuario_representante", Value("."), Value("")),
                        Value("-"),
                        Value(""),
                    )
                )
            ).filter(rut_rep_digits_db=rut_digits)
        else:
            queryset = LegacyEmpresa.objects.none()

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        serializer = LegacyEmpresaSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class LegacyEmpresaListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        # No usar select_related si la relación no existe en todas las empresas
        queryset = LegacyEmpresa.objects.all()

        # Filtrado por búsqueda (RUT o razón social)
        search_term = request.query_params.get('search', None)
        if search_term:
            from django.db.models import Q
            queryset = queryset.filter(
                Q(rut_empresa__icontains=search_term) | 
                Q(razon_social__icontains=search_term)
            )

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        serializer = LegacyEmpresaSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request, *args, **kwargs):
        serializer = LegacyEmpresaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class LegacyEmpresaConRepresentanteCreateView(APIView):
    """
    Endpoint transaccional para crear empresa y representante de forma atómica.
    Si falla alguna operación, se hace rollback completo.
    """
    permission_classes = [IsAdmin]

    @transaction.atomic
    def post(self, request, *args, **kwargs):
        # Validar datos de entrada
        empresa_data = request.data.get('empresa', {})
        representante_data = request.data.get('representante', {})

        if not empresa_data or not representante_data:
            return Response(
                {"detail": "Se requieren datos de 'empresa' y 'representante'."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validar que el representante sea tipo "Cliente" (id_tipo_usuario=2)
        if representante_data.get('id_tipo_usuario') != 2:
            return Response(
                {"detail": "El representante debe ser de tipo 'Cliente' (id_tipo_usuario=2)."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            # 1. Crear representante (usuario)
            usuario_serializer = LegacyUsuarioSerializer(data=representante_data)
            usuario_serializer.is_valid(raise_exception=True)
            usuario = usuario_serializer.save()

            # 2. Crear empresa vinculada al representante
            empresa_data['rut_usuario_representante'] = usuario.rut_usuario
            empresa_serializer = LegacyEmpresaSerializer(data=empresa_data)
            empresa_serializer.is_valid(raise_exception=True)
            empresa = empresa_serializer.save()

            # 3. Retornar ambos objetos creados
            return Response(
                {
                    "empresa": LegacyEmpresaSerializer(empresa).data,
                    "representante": LegacyUsuarioSerializer(usuario).data,
                    "message": "Empresa y representante creados exitosamente."
                },
                status=status.HTTP_201_CREATED
            )

        except Exception as e:
            # El rollback es automático por @transaction.atomic
            return Response(
                {"detail": f"Error al crear empresa y representante: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )


class LegacyEmpresaDetailView(APIView):
    permission_classes = [IsAdmin]

    def get_object(self, rut_empresa: str) -> LegacyEmpresa:
        try:
            return LegacyEmpresa.objects.get(rut_empresa=rut_empresa)
        except LegacyEmpresa.DoesNotExist as exc:
            raise Http404 from exc

    def get(self, request, rut_empresa: str, *args, **kwargs):
        empresa = self.get_object(rut_empresa)

        token = getattr(request, "auth", None)
        role = None
        rut_claim = None

        if token is not None and hasattr(token, "get"):
            role = token.get("role", None)
            rut_claim = token.get("rut_usuario", None)

        if role == "ADMIN":
            pass
        elif role == "EMPRESA" and rut_claim:
            if empresa.rut_usuario_representante != rut_claim:
                return Response(
                    {"detail": "No autorizado para consultar esta empresa."},
                    status=status.HTTP_403_FORBIDDEN,
                )
        else:
            return Response(
                {"detail": "No autorizado para consultar esta empresa."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = LegacyEmpresaSerializer(empresa)
        return Response(serializer.data)

    def patch(self, request, rut_empresa: str, *args, **kwargs):
        empresa = self.get_object(rut_empresa)
        serializer = LegacyEmpresaSerializer(empresa, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, rut_empresa: str, *args, **kwargs):
        empresa = self.get_object(rut_empresa)
        empresa.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
