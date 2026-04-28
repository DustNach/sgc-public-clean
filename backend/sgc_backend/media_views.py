"""
Vista para servir archivos media en producción.
"""
import os
from django.conf import settings
from django.http import FileResponse, Http404
from django.views import View


class ServeMediaView(View):
    """
    Vista para servir archivos media en producción.
    Gunicorn no sirve archivos estáticos/media automáticamente,
    por lo que necesitamos esta vista personalizada.
    """
    
    def get(self, request, path):
        """Sirve un archivo desde MEDIA_ROOT."""
        # Construir la ruta completa del archivo
        file_path = os.path.join(settings.MEDIA_ROOT, path)
        
        # Verificar que el archivo existe
        if not os.path.exists(file_path):
            raise Http404("Archivo no encontrado")
        
        # Verificar que es un archivo (no un directorio)
        if not os.path.isfile(file_path):
            raise Http404("Ruta no válida")
        
        # Servir el archivo
        return FileResponse(open(file_path, 'rb'))
