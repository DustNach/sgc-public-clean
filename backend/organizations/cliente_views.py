# author: Javier Ignacio Loncon Barria
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin

from sgc_backend.pagination import StandardResultsSetPagination
from .models import LegacyCliente
from .serializers import LegacyClienteSerializer


class LegacyClienteListCreateView(APIView):
    """
    View para listar y crear clientes (LegacyCliente).
    Endpoint: /api/v1/clientes/
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        """Listar todos los clientes."""
        queryset = LegacyCliente.objects.all().order_by('cliente_id')
        
        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        
        serializer = LegacyClienteSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request, *args, **kwargs):
        """Crear un nuevo cliente."""
        if not request.user.is_staff:
            return Response(
                {"detail": "No tienes permisos para crear clientes"}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = LegacyClienteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
