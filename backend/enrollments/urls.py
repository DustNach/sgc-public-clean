from django.urls import path

from .views import (
    LegacyRegistroListCreateView,
    LegacyRegistroDetailView,
    RegistroDocumentoView,
    LegacyInscripcionListCreateView,
    LegacyInscripcionDetailView,
    InscripcionParticipanteListView,
    InscripcionDiplomaUploadView,
    InscripcionCredencialUploadView,
    ParticipanteConInscripcionCreateView,
    RegistroExportView,
    RegistroEstadisticasView,
)
from .documento_views import (
    RegistroDocumentoDownloadView,
    RegistroDocumentoPublicView,
    RegistroDocumentoTokenView,
)
from .analytics_views import (
    DashboardAnalyticsView,
)


urlpatterns = [
    path("analytics/", DashboardAnalyticsView.as_view(), name="dashboard-analytics"),
    path("registros/", LegacyRegistroListCreateView.as_view(), name="registros-list-create"),
    path("registros/<int:id_registro>/", LegacyRegistroDetailView.as_view(), name="registros-detail"),
    path("registros/export/", RegistroExportView.as_view(), name="registros-export"),
    path("registros/estadisticas/", RegistroEstadisticasView.as_view(), name="registros-estadisticas"),
    path("registros/<int:id_registro>/documentos/", RegistroDocumentoView.as_view(), name="registro-documentos"),
    path("registros/<int:id_registro>/documentos/<int:documento_id>/download/", RegistroDocumentoDownloadView.as_view(), name="registro-documento-download"),
    path("registros/<int:id_registro>/documentos/<int:documento_id>/token/", RegistroDocumentoTokenView.as_view(), name="registro-documento-token"),
    path("registros/<int:id_registro>/documentos/<int:documento_id>/view/", RegistroDocumentoPublicView.as_view(), name="registro-documento-view"),
    path(
        "participantes/crear-con-inscripcion/",
        ParticipanteConInscripcionCreateView.as_view(),
        name="participante-con-inscripcion-create",
    ),
    path("inscripciones/", LegacyInscripcionListCreateView.as_view(), name="inscripciones-list-create"),
    path("inscripciones/<str:rut_usuario>/<int:codigo_curso>/<str:rut_empresa>/", LegacyInscripcionDetailView.as_view(), name="inscripciones-detail"),
    path(
        "inscripciones/<str:rut_usuario>/<int:codigo_curso>/<str:rut_empresa>/diploma/",
        InscripcionDiplomaUploadView.as_view(),
        name="inscripcion-diploma-upload",
    ),
    path(
        "inscripciones/<str:rut_usuario>/<int:codigo_curso>/<str:rut_empresa>/credencial/",
        InscripcionCredencialUploadView.as_view(),
        name="inscripcion-credencial-upload",
    ),
    path(
        "inscripciones/participantes/",
        InscripcionParticipanteListView.as_view(),
        name="inscripciones-participantes-list",
    ),
]
