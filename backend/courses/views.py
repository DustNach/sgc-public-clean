from django.http import Http404
from django.db import transaction, IntegrityError
from django.db.models import Max, Q
from django.conf import settings
import os
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
# author: Javier Ignacio Loncon Barria
from rest_framework.views import APIView

from sgc_backend.pagination import StandardResultsSetPagination
from accounts.permissions import IsAdminOrReadOnly

from enrollments.models import LegacyInscripcion
from .models import LegacyVersionCurso, LegacyCurso, LegacyCategoria
from .serializers import CursoVersionSerializer, RegistrarCursoSerializer, LegacyCursoSerializer, LegacyCategoriaSerializer, LegacyVersionCursoSerializer


def _save_uploaded_file(uploaded_file, subdir: str) -> str:
    """Guarda un archivo subido en MEDIA_ROOT/subdir y devuelve la ruta relativa.

    No usamos FileField porque los modelos legacy están gestionados externamente,
    así que persistimos solo la ruta en los CharField existentes.
    """

    media_root = settings.MEDIA_ROOT
    target_dir = os.path.join(media_root, subdir)
    os.makedirs(target_dir, exist_ok=True)

    base_name, ext = os.path.splitext(uploaded_file.name)
    safe_name = base_name.replace(" ", "_")[:50]
    final_name = f"{safe_name}{ext}"
    relative_path = os.path.join(subdir, final_name)
    full_path = os.path.join(media_root, relative_path)

    # Evitar sobrescribir silenciosamente: si existe, agregar sufijo numérico simple
    counter = 1
    while os.path.exists(full_path):
        final_name = f"{safe_name}_{counter}{ext}"
        relative_path = os.path.join(subdir, final_name)
        full_path = os.path.join(media_root, relative_path)
        counter += 1

    with open(full_path, "wb+") as destination:
        for chunk in uploaded_file.chunks():
            destination.write(chunk)

    return relative_path.replace("\\", "/")


def _build_file_url(request, path: str | None) -> str | None:
    """Construye una URL absoluta para un path de archivo almacenado en MEDIA.

    Si el valor ya parece una URL absoluta (http/https), se devuelve tal cual.
    """

    if not path:
        return None

    if path.startswith("http://") or path.startswith("https://"):
        return path

    media_path = f"{settings.MEDIA_URL}{path.lstrip('/')}"
    return request.build_absolute_uri(media_path)


class LegacyCategoriaListView(APIView):
    """Vista para listar todas las categorías."""
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        categorias = LegacyCategoria.objects.all()
        serializer = LegacyCategoriaSerializer(categorias, many=True)
        return Response(serializer.data)


class LegacyCursoListView(APIView):
    """Vista para listar todos los cursos (tabla curso)."""
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        cursos = LegacyCurso.objects.select_related("categoria").all()

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(cursos, request, view=self)

        serializer = LegacyCursoSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)


class CursoVersionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        try:
            # Usar only() para optimizar query y evitar race conditions
            versiones = LegacyVersionCurso.objects.select_related(
                "curso__categoria"
            ).only(
                'codigo_curso', 'fecha_inicio', 'fecha_fin', 'informe_cierre',
                'curso__codigo_sence', 'curso__nombre_curso', 'curso__modalidad', 
                'curso__propuesta_curso', 'curso__categoria__nombre_categoria'
            ).all()

            # Filtros de búsqueda
            search = request.query_params.get('search')
            codigo_curso = request.query_params.get('codigo_curso')
            nombre_curso = request.query_params.get('nombre_curso')
            codigo_sence = request.query_params.get('codigo_sence')
            
            if search:
                versiones = versiones.filter(
                    Q(codigo_curso__icontains=search) |
                    Q(curso__nombre_curso__icontains=search) |
                    Q(curso__codigo_sence__icontains=search)
                )
            
            if codigo_curso:
                versiones = versiones.filter(codigo_curso__icontains=codigo_curso)
            
            if nombre_curso:
                versiones = versiones.filter(curso__nombre_curso__icontains=nombre_curso)
            
            if codigo_sence:
                versiones = versiones.filter(curso__codigo_sence__icontains=codigo_sence)
            
            if search or codigo_curso or nombre_curso or codigo_sence:
                versiones = versiones[:50]

            paginator = StandardResultsSetPagination()
            page = paginator.paginate_queryset(versiones, request, view=self)

            serializer = LegacyVersionCursoSerializer(page, many=True, context={'request': request})
            return paginator.get_paginated_response(serializer.data)
            
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error in CursoVersionListView: {e}", exc_info=True)
            return Response(
                {"detail": "Error al obtener versiones de cursos. Por favor, intente nuevamente."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class CursoVersionDetailView(APIView):
    permission_classes = [IsAdminOrReadOnly]

    def get(self, request, codigo_curso: int, *args, **kwargs):
        try:
            version = LegacyVersionCurso.objects.select_related("curso__categoria").get(
                codigo_curso=codigo_curso
            )
        except LegacyVersionCurso.DoesNotExist as exc:
            raise Http404 from exc

        curso = version.curso
        categoria = curso.categoria

        data = {
            "codigo_curso": version.codigo_curso,
            "codigo_sence": curso.codigo_sence,
            "nombre_curso": curso.nombre_curso,
            "modalidad": curso.modalidad,
            "fecha_inicio": version.fecha_inicio,
            "fecha_fin": version.fecha_fin,
            "categoria_nombre": categoria.nombre_categoria,
            "propuesta_curso": _build_file_url(request, curso.propuesta_curso),
            "informe_cierre": _build_file_url(request, version.informe_cierre),
        }

        serializer = CursoVersionSerializer(data)
        return Response(serializer.data)

    def delete(self, request, codigo_curso: int, *args, **kwargs):
        try:
            version = LegacyVersionCurso.objects.get(codigo_curso=codigo_curso)
        except LegacyVersionCurso.DoesNotExist as exc:
            raise Http404 from exc

        # Antes de eliminar, verificamos si existen inscripciones asociadas a este curso.
        # La base de datos legacy tiene una FK desde `inscripcion` hacia `version_curso`,
        # por lo que un DELETE directo provocaría IntegrityError si hay registros hijos.
        if LegacyInscripcion.objects.filter(codigo_curso=codigo_curso).exists():
            count = (
                LegacyInscripcion.objects.filter(codigo_curso=codigo_curso)
                .values("rut_usuario", "rut_empresa")
                .count()
            )

            return Response(
                {
                    "detail": (
                        "No se puede eliminar esta versión de curso porque existen "
                        f"{count} inscripciones asociadas en la tabla legacy. "
                        "Elimine o reprograme esas inscripciones antes de borrar "
                        "la versión, o bien marque el curso como no vigente en su lugar."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            version.delete()
        except IntegrityError:
            # Salvaguarda adicional por si la FK en la base de datos está configurada
            # de forma diferente a lo esperado.
            return Response(
                {
                    "detail": (
                        "No se pudo eliminar la versión de curso porque está siendo "
                        "referenciada por otras tablas en la base de datos legacy."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(status=status.HTTP_204_NO_CONTENT)


class CursoPropuestaUploadView(APIView):
    """Subir/Actualizar propuesta de curso (archivo) asociada a una versión.

    Actualiza el campo LegacyCurso.propuesta_curso guardando solo la ruta.
    """

    permission_classes = [IsAdminOrReadOnly]

    def post(self, request, codigo_curso: int, *args, **kwargs):
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            version = LegacyVersionCurso.objects.select_related("curso").get(
                codigo_curso=codigo_curso
            )
        except LegacyVersionCurso.DoesNotExist as exc:
            raise Http404 from exc

        relative_path = _save_uploaded_file(file_obj, "cursos/propuestas")

        curso = version.curso
        curso.propuesta_curso = relative_path
        curso.save(update_fields=["propuesta_curso"])

        file_url = _build_file_url(request, relative_path)
        return Response({"file_url": file_url}, status=status.HTTP_201_CREATED)

    def put(self, request, codigo_curso: int, *args, **kwargs):
        """Actualizar propuesta de curso existente."""
        return self._handle_file_upload(request, codigo_curso, "cursos/propuestas", is_update=True)

    def patch(self, request, codigo_curso: int, *args, **kwargs):
        """Actualizar propuesta de curso existente (parcial)."""
        return self._handle_file_upload(request, codigo_curso, "cursos/propuestas", is_update=True)

    def _handle_file_upload(self, request, codigo_curso: int, subdir: str, is_update: bool = False):
        """Maneja la subida/actualización de archivos."""
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            version = LegacyVersionCurso.objects.select_related("curso").get(
                codigo_curso=codigo_curso
            )
        except LegacyVersionCurso.DoesNotExist as exc:
            raise Http404 from exc

        # Si es una actualización y ya existe un archivo, eliminar el anterior
        if is_update:
            curso = version.curso
            if curso.propuesta_curso:
                old_file_path = os.path.join(settings.MEDIA_ROOT, curso.propuesta_curso)
                if os.path.exists(old_file_path):
                    try:
                        os.remove(old_file_path)
                    except OSError:
                        # Log error but continue with upload
                        pass

        relative_path = _save_uploaded_file(file_obj, subdir)

        curso = version.curso
        curso.propuesta_curso = relative_path
        curso.save(update_fields=["propuesta_curso"])

        file_url = _build_file_url(request, relative_path)
        status_code = status.HTTP_200_OK if is_update else status.HTTP_201_CREATED
        return Response({"file_url": file_url, "message": "Archivo actualizado correctamente" if is_update else "Archivo subido correctamente"}, status=status_code)


class CursoInformeCierreUploadView(APIView):
    """Subir/Actualizar informe de cierre asociado a una versión de curso."""

    permission_classes = [IsAdminOrReadOnly]

    def post(self, request, codigo_curso: int, *args, **kwargs):
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            version = LegacyVersionCurso.objects.get(codigo_curso=codigo_curso)
        except LegacyVersionCurso.DoesNotExist as exc:
            raise Http404 from exc

        relative_path = _save_uploaded_file(file_obj, "cursos/informes_cierre")

        version.informe_cierre = relative_path
        version.save(update_fields=["informe_cierre"])

        file_url = _build_file_url(request, relative_path)
        return Response({"file_url": file_url}, status=status.HTTP_201_CREATED)

    def put(self, request, codigo_curso: int, *args, **kwargs):
        """Actualizar informe de cierre existente."""
        return self._handle_file_upload(request, codigo_curso, "cursos/informes_cierre", is_update=True)

    def patch(self, request, codigo_curso: int, *args, **kwargs):
        """Actualizar informe de cierre existente (parcial)."""
        return self._handle_file_upload(request, codigo_curso, "cursos/informes_cierre", is_update=True)

    def _handle_file_upload(self, request, codigo_curso: int, subdir: str, is_update: bool = False):
        """Maneja la subida/actualización de archivos."""
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            version = LegacyVersionCurso.objects.get(codigo_curso=codigo_curso)
        except LegacyVersionCurso.DoesNotExist as exc:
            raise Http404 from exc

        # Si es una actualización y ya existe un archivo, eliminar el anterior
        if is_update and version.informe_cierre:
            old_file_path = os.path.join(settings.MEDIA_ROOT, version.informe_cierre)
            if os.path.exists(old_file_path):
                try:
                    os.remove(old_file_path)
                except OSError:
                    # Log error but continue with upload
                    pass

        relative_path = _save_uploaded_file(file_obj, subdir)

        version.informe_cierre = relative_path
        version.save(update_fields=["informe_cierre"])

        file_url = _build_file_url(request, relative_path)
        status_code = status.HTTP_200_OK if is_update else status.HTTP_201_CREATED
        return Response({"file_url": file_url, "message": "Archivo actualizado correctamente" if is_update else "Archivo subido correctamente"}, status=status_code)


class RegistrarNuevoCursoView(APIView):
    """Crea un nuevo curso y/o versión de curso según el payload recibido.

    Se apoya en el serializer RegistrarCursoSerializer, que espera un cuerpo
    similar al que hoy envía la pantalla RegistrarCursos del frontend.
    """

    permission_classes = [IsAdminOrReadOnly]

    def post(self, request, *args, **kwargs):
        import traceback
        import logging
        logger = logging.getLogger(__name__)
        
        try:
            logger.info(f"=== INICIO REGISTRO CURSO ===")
            logger.info(f"Request data: {request.data}")
            
            serializer = RegistrarCursoSerializer(data=request.data)
            if not serializer.is_valid():
                logger.error(f"❌ Validation errors: {serializer.errors}")
                return Response({
                    "detail": "Error de validación en los datos enviados",
                    "errors": serializer.errors
                }, status=status.HTTP_400_BAD_REQUEST)
            
            data = serializer.validated_data
            logger.info(f"✅ Validated data: {data}")
            
            course_type = data["courseType"]
            is_new_course = data["isNewCourse"]
            version_data = data["versionCursoData"]
            curso_data = data.get("cursoData")
            
            logger.info(f"📋 course_type={course_type}, is_new_course={is_new_course}")

            with transaction.atomic():
                # 1) Resolver curso (crear uno nuevo o reutilizar existente)
                if is_new_course:
                    if not curso_data:
                        return Response(
                            {"detail": "cursoData es requerido cuando isNewCourse es true."},
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                    codigo_sence = curso_data.get("codigo_sence")
                    if codigo_sence is None:
                        # Generar un nuevo codigo_sence secuencial simple
                        max_codigo = LegacyCurso.objects.aggregate(max_cs=Max("codigo_sence"))[
                            "max_cs"
                        ] or 0
                        codigo_sence = max_codigo + 1

                    # Verificar si el curso ya existe (por si el frontend no lo detectó)
                    try:
                        curso = LegacyCurso.objects.get(codigo_sence=codigo_sence)
                    except LegacyCurso.DoesNotExist:
                        # El curso no existe, crearlo
                        try:
                            categoria = LegacyCategoria.objects.get(
                                pk=curso_data["categoria_id"]
                            )
                        except LegacyCategoria.DoesNotExist:
                            return Response(
                                {"detail": "La categoría especificada no existe."},
                                status=status.HTTP_400_BAD_REQUEST,
                            )

                        curso = LegacyCurso.objects.create(
                            codigo_sence=codigo_sence,
                            nombre_curso=curso_data["nombre_curso"],
                            modalidad=curso_data["modalidad"],
                            categoria=categoria,
                        )
                else:
                    codigo_sence = version_data.get("codigo_sence")
                    if codigo_sence is None:
                        return Response(
                            {
                                "detail": "codigo_sence es requerido cuando isNewCourse es false.",
                            },
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                    try:
                        curso = LegacyCurso.objects.get(codigo_sence=codigo_sence)
                    except LegacyCurso.DoesNotExist:
                        return Response(
                            {
                                "detail": f"No se encontró curso con codigo_sence {codigo_sence}.",
                            },
                            status=status.HTTP_400_BAD_REQUEST,
                        )

                # 2) Resolver codigo_curso para la versión
                codigo_curso = version_data.get("codigo_curso")
                
                # Verificar si el codigo_curso ya existe
                if codigo_curso is not None:
                    if LegacyVersionCurso.objects.filter(codigo_curso=codigo_curso).exists():
                        codigo_curso = None  # Forzar generación automática
                
                if codigo_curso is None:
                    # Generación automática según tipo de curso
                    if course_type == "individual":
                        min_code, max_code = 1_000_000, 1_999_999
                        max_existing = (
                            LegacyVersionCurso.objects.filter(
                                codigo_curso__gte=min_code, codigo_curso__lte=max_code
                            ).aggregate(max_cc=Max("codigo_curso"))["max_cc"]
                        )
                        codigo_curso = min_code if max_existing is None else max_existing + 1
                    elif course_type == "no_sence_empresa":
                        min_code, max_code = 2_000_000, 2_999_999
                        max_existing = (
                            LegacyVersionCurso.objects.filter(
                                codigo_curso__gte=min_code, codigo_curso__lte=max_code
                            ).aggregate(max_cc=Max("codigo_curso"))["max_cc"]
                        )
                        codigo_curso = min_code if max_existing is None else max_existing + 1
                    else:
                        # Para cursos SENCE, si no se entrega codigo_curso, usamos un corrrelativo global
                        max_existing = (
                            LegacyVersionCurso.objects.aggregate(max_cc=Max("codigo_curso"))["max_cc"]
                        ) or 0
                        codigo_curso = max_existing + 1

                version = LegacyVersionCurso.objects.create(
                    codigo_curso=codigo_curso,
                    curso=curso,
                    fecha_inicio=version_data["fecha_inicio"],
                    fecha_fin=version_data["fecha_fin"],
                )

            logger.info(f"🎉 CURSO CREADO EXITOSAMENTE: codigo_curso={version.codigo_curso}")
            return Response({"codigo_curso": version.codigo_curso}, status=status.HTTP_201_CREATED)
        except Exception as e:
            logger.error(f"💥 ERROR AL REGISTRAR CURSO: {str(e)}")
            logger.error(f"💥 TRACEBACK COMPLETO:\n{traceback.format_exc()}")
            return Response({
                "detail": f"Error interno del servidor: {str(e)}"
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ActualizarVersionCursoView(APIView):
    """Actualiza datos básicos del curso y las fechas de una versión existente."""

    permission_classes = [IsAdminOrReadOnly]

    def put(self, request, codigo_curso: int, *args, **kwargs):
        serializer = RegistrarCursoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        version_data = data["versionCursoData"]
        curso_data = data.get("cursoData")

        try:
            version = LegacyVersionCurso.objects.select_related("curso").get(
                codigo_curso=codigo_curso
            )
        except LegacyVersionCurso.DoesNotExist as exc:
            raise Http404 from exc

        with transaction.atomic():
            curso = version.curso

            # Actualizar datos del curso si vienen en el payload
            if curso_data:
                nombre = curso_data.get("nombre_curso")
                modalidad = curso_data.get("modalidad")
                categoria_id = curso_data.get("categoria_id")

                if nombre is not None:
                    curso.nombre_curso = nombre
                if modalidad is not None:
                    curso.modalidad = modalidad
                if categoria_id is not None:
                    try:
                        categoria = LegacyCategoria.objects.get(pk=categoria_id)
                    except LegacyCategoria.DoesNotExist:
                        return Response(
                            {"detail": "La categoría especificada no existe."},
                            status=status.HTTP_400_BAD_REQUEST,
                        )
                    curso.categoria = categoria

                curso.save()

            # Actualizar fechas de la versión
            fecha_inicio = version_data.get("fecha_inicio")
            fecha_fin = version_data.get("fecha_fin")

            if fecha_inicio is not None:
                version.fecha_inicio = fecha_inicio
            if fecha_fin is not None:
                version.fecha_fin = fecha_fin

            version.save()

        return Response({"codigo_curso": version.codigo_curso}, status=status.HTTP_200_OK)
