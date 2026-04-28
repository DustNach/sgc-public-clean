from django.urls import path

from .views import (
    LegacyCategoriaListView,
    LegacyCursoListView,
    CursoVersionListView,
    CursoVersionDetailView,
    RegistrarNuevoCursoView,
    ActualizarVersionCursoView,
    CursoPropuestaUploadView,
    CursoInformeCierreUploadView,
)


urlpatterns = [
    path("categorias/", LegacyCategoriaListView.as_view(), name="categorias-list"),
    path("cursos/", LegacyCursoListView.as_view(), name="cursos-list"),
    path("curso-versiones/", CursoVersionListView.as_view(), name="curso-versiones-list"),
    path("curso-versiones/<int:codigo_curso>/", CursoVersionDetailView.as_view(), name="curso-versiones-detail"),
    path("registrar-nuevo-curso/", RegistrarNuevoCursoView.as_view(), name="registrar-nuevo-curso"),
    path(
        "actualizar-version-curso/<int:codigo_curso>/",
        ActualizarVersionCursoView.as_view(),
        name="actualizar-version-curso",
    ),
    path(
        "curso-versiones/<int:codigo_curso>/propuesta/",
        CursoPropuestaUploadView.as_view(),
        name="curso-propuesta-upload",
    ),
    path(
        "curso-versiones/<int:codigo_curso>/informe-cierre/",
        CursoInformeCierreUploadView.as_view(),
        name="curso-informe-cierre-upload",
    ),
]
