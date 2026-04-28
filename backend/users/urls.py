from django.urls import path

from .views import LegacyUsuarioListCreateView, LegacyUsuarioDetailView, LegacyParticipanteListView


urlpatterns = [
    path("participantes/", LegacyParticipanteListView.as_view(), name="participantes-list"),
    path("usuarios/", LegacyUsuarioListCreateView.as_view(), name="usuarios-list-create"),
    path("usuarios/<str:rut_usuario>/", LegacyUsuarioDetailView.as_view(), name="usuarios-detail"),
]
