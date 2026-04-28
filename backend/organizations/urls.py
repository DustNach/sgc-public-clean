from django.urls import path

from .views import (
    LegacyEmpresaListCreateView,
    LegacyEmpresaDetailView,
    LegacyEmpresaMineListView,
    LegacyEmpresaConRepresentanteCreateView,
)
from .cliente_views import LegacyClienteListCreateView


urlpatterns = [
    path("clientes/", LegacyClienteListCreateView.as_view(), name="clientes-list"),  # Endpoint correcto para clientes
    path("empresas/mis-empresas/", LegacyEmpresaMineListView.as_view(), name="empresas-mine"),
    path("empresas/crear-con-representante/", LegacyEmpresaConRepresentanteCreateView.as_view(), name="empresas-crear-con-representante"),
    path("empresas/", LegacyEmpresaListCreateView.as_view(), name="empresas-list-create"),
    path("empresas/<str:rut_empresa>/", LegacyEmpresaDetailView.as_view(), name="empresas-detail"),
]
