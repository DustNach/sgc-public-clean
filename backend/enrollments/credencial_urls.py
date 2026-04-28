from django.urls import path
from .credencial_views import CredencialManagementView

app_name = 'enrollments'

urlpatterns = [
    # ... tus URLs existentes ...
    
    # URLs para gestión de credenciales
    path('credenciales/<str:rut_usuario>/<int:codigo_curso>/<str:rut_empresa>/', 
         CredencialManagementView.as_view(), 
         name='credencial-management'),
]
