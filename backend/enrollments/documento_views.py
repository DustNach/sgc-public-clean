"""
Vista para descargar/visualizar documentos de registros.
"""
import os
from django.conf import settings
from django.http import FileResponse, Http404
from django.core.cache import cache
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from accounts.permissions import IsAdmin
from .models import RegistroDocumento


def _get_content_type(file_path: str) -> str:
    """Determina el content type basado en la extensión del archivo."""
    file_lower = file_path.lower()
    
    if file_lower.endswith('.pdf'):
        return 'application/pdf'
    elif file_lower.endswith(('.jpg', '.jpeg')):
        return 'image/jpeg'
    elif file_lower.endswith('.png'):
        return 'image/png'
    elif file_lower.endswith('.doc'):
        return 'application/msword'
    elif file_lower.endswith('.docx'):
        return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    elif file_lower.endswith('.xls'):
        return 'application/vnd.ms-excel'
    elif file_lower.endswith('.xlsx'):
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    
    return 'application/octet-stream'


class RegistroDocumentoDownloadView(APIView):
    """Vista para descargar/visualizar un documento específico (requiere autenticación)."""
    permission_classes = [IsAdmin]

    def get(self, request, id_registro: int, documento_id: int, *args, **kwargs):
        """Descarga o visualiza un documento."""
        try:
            documento = RegistroDocumento.objects.get(
                id=documento_id,
                id_registro=id_registro
            )
        except RegistroDocumento.DoesNotExist as exc:
            raise Http404("Documento no encontrado") from exc

        file_full_path = os.path.join(settings.MEDIA_ROOT, documento.file_path)
        
        if not os.path.exists(file_full_path):
            raise Http404("Archivo no encontrado en el servidor")

        content_type = _get_content_type(file_full_path)

        response = FileResponse(
            open(file_full_path, 'rb'),
            content_type=content_type
        )
        
        # Para PDFs e imágenes, mostrar inline (en el navegador)
        # Para otros archivos, forzar descarga
        if content_type in ['application/pdf', 'image/jpeg', 'image/png']:
            response['Content-Disposition'] = f'inline; filename="{documento.original_name}"'
        else:
            response['Content-Disposition'] = f'attachment; filename="{documento.original_name}"'
        
        return response


class RegistroDocumentoPublicView(APIView):
    """Vista pública para visualizar documentos con token temporal."""
    permission_classes = []  # Sin autenticación requerida
    authentication_classes = []  # Sin autenticación

    def get(self, request, id_registro: int, documento_id: int, *args, **kwargs):
        """Visualiza documento con token temporal."""
        token = request.GET.get('token')
        
        if not token:
            raise Http404("Token requerido")
        
        # Validar token temporal (válido por 8 horas = 28800 segundos)
        cache_key = f"doc_token_{id_registro}_{documento_id}_{token}"
        if not cache.get(cache_key):
            raise Http404("Token inválido o expirado")
        
        try:
            documento = RegistroDocumento.objects.get(
                id=documento_id,
                id_registro=id_registro
            )
        except RegistroDocumento.DoesNotExist as exc:
            raise Http404("Documento no encontrado") from exc
        
        file_full_path = os.path.join(settings.MEDIA_ROOT, documento.file_path)
        
        if not os.path.exists(file_full_path):
            raise Http404("Archivo no encontrado en el servidor")
        
        content_type = _get_content_type(file_full_path)
        
        response = FileResponse(
            open(file_full_path, 'rb'),
            content_type=content_type
        )
        
        # Para PDFs e imágenes, mostrar inline
        if content_type in ['application/pdf', 'image/jpeg', 'image/png']:
            response['Content-Disposition'] = f'inline; filename="{documento.original_name}"'
            # Permitir iframe desde mismo origen
            response['X-Frame-Options'] = 'SAMEORIGIN'
        else:
            response['Content-Disposition'] = f'attachment; filename="{documento.original_name}"'
        
        return response


class RegistroDocumentoTokenView(APIView):
    """Genera token temporal para visualizar documento."""
    permission_classes = [IsAdmin]

    def post(self, request, id_registro: int, documento_id: int, *args, **kwargs):
        """Genera token temporal de 8 horas para visualizar documento."""
        # Verificar que el documento existe
        try:
            RegistroDocumento.objects.get(
                id=documento_id,
                id_registro=id_registro
            )
        except RegistroDocumento.DoesNotExist as exc:
            raise Http404("Documento no encontrado") from exc
        
        # Generar token aleatorio seguro
        import secrets
        token = secrets.token_urlsafe(32)
        cache_key = f"doc_token_{id_registro}_{documento_id}_{token}"
        
        # Guardar en cache por 8 horas (28800 segundos)
        cache.set(cache_key, True, 28800)
        
        # Generar URL pública con token
        url = request.build_absolute_uri(
            f"/api/v1/registros/{id_registro}/documentos/{documento_id}/view/?token={token}"
        )
        
        return Response({"url": url}, status=status.HTTP_200_OK)
