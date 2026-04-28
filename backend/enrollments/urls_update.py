from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
# ... tus rutas existentes ...

urlpatterns = [
    # ... tus URLs existentes ...
    
    # URLs para gestión de credenciales
    path('credenciales/<str:rut_usuario>/<int:codigo_curso>/<str:rut_empresa>/', 
         views.CredencialManagementView.as_view(), 
         name='credencial-management'),
]
