# author: Javier Ignacio Loncon Barria
from django.http import Http404, FileResponse
from django.conf import settings
from django.db import transaction
from django.db.models import Value
from django.db.models.functions import Replace, Upper
import os
import mimetypes
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import UserRateThrottle

from sgc_backend.pagination import StandardResultsSetPagination
from accounts.permissions import IsAdminOrReadOnly, IsAdmin
from users.serializers import LegacyUsuarioSerializer

from organizations.models import LegacyEmpresa, LegacyCliente
from users.models import LegacyUsuario, LegacyTipoUsuario
from courses.models import LegacyVersionCurso

from .models import LegacyRegistro, LegacyInscripcion, RegistroDocumento
from .audit import RegistroAuditLog
from .constants import MAX_FILE_SIZE, ALLOWED_FILE_TYPES, ALLOWED_FILE_EXTENSIONS
from .serializers import (
    LegacyRegistroSerializer,
    LegacyInscripcionSerializer,
    InscripcionParticipanteSerializer,
    RegistroDocumentoSerializer,
)


class DocumentUploadThrottle(UserRateThrottle):
    """Rate limiting para uploads de documentos."""
    rate = '20/hour'  # 20 uploads por hora por usuario


def _validate_uploaded_file(uploaded_file) -> tuple[bool, str]:
    """Valida tamaño y tipo de archivo.
    
    Returns:
        Tupla (es_valido, mensaje_error)
    """
    # Validar tamaño
    if uploaded_file.size > MAX_FILE_SIZE:
        size_mb = MAX_FILE_SIZE / (1024 * 1024)
        return False, f"Archivo muy grande. Máximo: {size_mb}MB"
    
    # Validar tipo MIME
    if uploaded_file.content_type not in ALLOWED_FILE_TYPES:
        return False, f"Tipo de archivo no permitido: {uploaded_file.content_type}"
    
    # Validar extensión
    _, ext = os.path.splitext(uploaded_file.name)
    if ext.lower() not in ALLOWED_FILE_EXTENSIONS:
        return False, f"Extensión de archivo no permitida: {ext}"
    
    return True, ""


def _save_uploaded_file(uploaded_file, subdir: str) -> str:
    """Guarda un archivo en MEDIA_ROOT/subdir y devuelve la ruta relativa.
    
    Args:
        uploaded_file: Archivo subido
        subdir: Subdirectorio donde guardar
        
    Returns:
        Ruta relativa del archivo guardado
    """
    media_root = settings.MEDIA_ROOT
    target_dir = os.path.join(media_root, subdir)
    os.makedirs(target_dir, exist_ok=True)

    base_name, ext = os.path.splitext(uploaded_file.name)
    # Sanitizar nombre de archivo
    safe_name = base_name.replace(" ", "_").replace("..", "")[:50]
    # Remover caracteres peligrosos
    safe_name = "".join(c for c in safe_name if c.isalnum() or c in "_-")
    
    final_name = f"{safe_name}{ext}"
    relative_path = os.path.join(subdir, final_name)
    full_path = os.path.join(media_root, relative_path)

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
    if not path:
        return None

    if path.startswith("http://") or path.startswith("https://"):
        return path

    media_path = f"{settings.MEDIA_URL}{path.lstrip('/')}"
    return request.build_absolute_uri(media_path)


class LegacyRegistroListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        import logging
        logger = logging.getLogger(__name__)
        
        queryset = LegacyRegistro.objects.all().order_by("id_registro")

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        serializer = LegacyRegistroSerializer(page, many=True)
        
        # Logging de consulta
        logger.info(f"GET /registros/ - User: {request.user} - Total: {queryset.count()} registros")
        
        return paginator.get_paginated_response(serializer.data)

    def post(self, request, *args, **kwargs):
        import logging
        from datetime import datetime
        logger = logging.getLogger(__name__)
        
        # Validaciones específicas para seguimiento
        data = request.data
        errors = {}
        
        # Validación de fechas
        if data.get('fecha_inicio') and data.get('fecha_fin'):
            if data['fecha_inicio'] > data['fecha_fin']:
                errors['fechas'] = 'La fecha de inicio no puede ser posterior a la fecha de fin'
        
        # Validación de participantes
        if data.get('num_participantes') and data.get('num_participantes_asist'):
            if data['num_participantes_asist'] > data['num_participantes']:
                errors['participantes'] = 'Los asistentes no pueden superar el total de participantes'
        
        # Validación de facturación
        total_facturado = data.get('total_facturado', 0)
        fact_otic = data.get('facturacion_otic', 0)
        fact_empresa = data.get('facturacion_costo_empresa', 0)
        
        if total_facturado != (fact_otic + fact_empresa):
            errors['facturacion'] = 'El total facturado debe igual la suma de OTIC + Empresa'
        
        if errors:
            logger.warning(f"POST /registros/ - Validación fallida: {errors}")
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        
        # Logging de creación
        logger.info(f"POST /registros/ - Creando registro: {data.get('nombre_curso')} - Empresa: {data.get('razon_social')}")
        
        serializer = LegacyRegistroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Guardar con logging adicional
        instance = serializer.save()
        
        # Crear log de auditoría
        RegistroAuditLog.objects.create(
            id_registro=instance.id_registro,
            usuario=request.user.username if request.user.is_authenticated else 'anonymous',
            accion=RegistroAuditLog.ACCION_CREATE,
            valor_nuevo=f"Curso: {instance.nombre_curso}, Empresa: {instance.razon_social}",
            ip_address=request.META.get('REMOTE_ADDR'),
            user_agent=request.META.get('HTTP_USER_AGENT', '')[:500]
        )
        
        # Logging de éxito
        logger.info(f"POST /registros/ - Registro creado exitosamente: ID {instance.id_registro}")
        
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class LegacyRegistroDetailView(APIView):
    permission_classes = [IsAdmin]

    def get_object(self, id_registro: int) -> LegacyRegistro:
        try:
            return LegacyRegistro.objects.get(id_registro=id_registro)
        except LegacyRegistro.DoesNotExist as exc:
            raise Http404 from exc

    def get(self, request, id_registro: int, *args, **kwargs):
        import logging
        logger = logging.getLogger(__name__)
        
        registro = self.get_object(id_registro)
        serializer = LegacyRegistroSerializer(registro)
        
        # Logging de consulta individual
        logger.info(f"GET /registros/{id_registro}/ - User: {request.user} - Registro: {registro.nombre_curso}")
        
        return Response(serializer.data)

    def patch(self, request, id_registro: int, *args, **kwargs):
        import logging
        logger = logging.getLogger(__name__)
        
        registro = self.get_object(id_registro)
        
        # Guardar estado anterior para logging
        estado_anterior = {
            'estado_curso': registro.estado_curso,
            'estado_pago': registro.estado_pago,
        }
        
        # Validaciones específicas para actualización
        data = request.data
        errors = {}
        
        # Validación de cambio de estado
        if 'estado_curso' in data:
            estados_permitidos = ['Propuesta', 'Confirmado', 'En Progreso', 'Finalizado', 'Liquidado', 'Rechazado']
            if data['estado_curso'] not in estados_permitidos:
                errors['estado_curso'] = f'Estado no válido. Permitidos: {", ".join(estados_permitidos)}'
        
        # Validación de cambio de estado de pago
        if 'estado_pago' in data:
            estados_pago_permitidos = ['Pendiente', 'Parcial', 'CE+OTIC Pagada', 'Pagado', 'No Pagado']
            if data['estado_pago'] not in estados_pago_permitidos:
                errors['estado_pago'] = f'Estado de pago no válido. Permitidos: {", ".join(estados_pago_permitidos)}'
        
        if errors:
            logger.warning(f"PATCH /registros/{id_registro}/ - Validación fallida: {errors}")
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = LegacyRegistroSerializer(registro, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        
        # Guardar cambios
        instance = serializer.save()
        
        # Crear logs de auditoría para cada campo modificado
        for campo, valor_anterior in estado_anterior.items():
            if campo in data:
                valor_nuevo = getattr(instance, campo)
                if str(valor_nuevo) != str(valor_anterior):
                    RegistroAuditLog.objects.create(
                        id_registro=id_registro,
                        usuario=request.user.username if request.user.is_authenticated else 'anonymous',
                        accion=RegistroAuditLog.ACCION_UPDATE,
                        campo_modificado=campo,
                        valor_anterior=str(valor_anterior),
                        valor_nuevo=str(valor_nuevo),
                        ip_address=request.META.get('REMOTE_ADDR'),
                        user_agent=request.META.get('HTTP_USER_AGENT', '')[:500]
                    )
        
        # Logging de cambios
        cambios = []
        for campo, valor_anterior in estado_anterior.items():
            if campo in data and str(getattr(instance, campo)) != str(valor_anterior):
                cambios.append(f"{campo}: {valor_anterior} → {getattr(instance, campo)}")
        
        if cambios:
            logger.info(f"PATCH /registros/{id_registro}/ - User: {request.user} - Cambios: {', '.join(cambios)}")
        
        return Response(serializer.data)

    def delete(self, request, id_registro: int, *args, **kwargs):
        import logging
        logger = logging.getLogger(__name__)
        
        registro = self.get_object(id_registro)
        
        # Logging de eliminación
        logger.warning(f"DELETE /registros/{id_registro}/ - User: {request.user} - Eliminando: {registro.nombre_curso}")
        
        # Verificar si hay inscripciones asociadas
        from .models import LegacyInscripcion
        inscripciones_asociadas = LegacyInscripcion.objects.filter(codigo_curso=registro.codigo_curso).count()
        
        if inscripciones_asociadas > 0:
            logger.error(f"DELETE /registros/{id_registro}/ - Error: {inscripciones_asociadas} inscripciones asociadas")
            return Response(
                {'detail': f'No se puede eliminar el registro. Tiene {inscripciones_asociadas} inscripciones asociadas.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        registro.delete()
        
        # Logging de éxito
        logger.info(f"DELETE /registros/{id_registro}/ - Registro eliminado exitosamente")
        
        return Response(status=status.HTTP_204_NO_CONTENT)


class RegistroDocumentoView(APIView):
    """Vista para listar y crear documentos de un registro específico."""
    permission_classes = [IsAdmin]
    throttle_classes = [DocumentUploadThrottle]

    def get(self, request, id_registro: int, *args, **kwargs):
        """Lista todos los documentos de un registro."""
        import logging
        logger = logging.getLogger(__name__)
        
        # Verificar que el registro existe
        try:
            LegacyRegistro.objects.get(id_registro=id_registro)
        except LegacyRegistro.DoesNotExist as exc:
            raise Http404("Registro no encontrado") from exc

        documentos = RegistroDocumento.objects.filter(id_registro=id_registro).order_by("-uploaded_at")
        serializer = RegistroDocumentoSerializer(documentos, many=True, context={'request': request})
        
        logger.info(f"GET /registros/{id_registro}/documentos/ - User: {request.user} - Total: {len(documentos)}")
        
        return Response(serializer.data)

    def post(self, request, id_registro: int, *args, **kwargs):
        """Crea un nuevo documento para un registro."""
        import logging
        logger = logging.getLogger(__name__)
        
        # Verificar que el registro existe
        try:
            registro = LegacyRegistro.objects.get(id_registro=id_registro)
        except LegacyRegistro.DoesNotExist as exc:
            raise Http404("Registro no encontrado") from exc

        # Validar que se envió un archivo
        uploaded_file = request.FILES.get("file")
        if not uploaded_file:
            logger.warning(f"POST /registros/{id_registro}/documentos/ - No se envió archivo")
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # VALIDAR TAMAÑO Y TIPO DE ARCHIVO
        is_valid, error_msg = _validate_uploaded_file(uploaded_file)
        if not is_valid:
            logger.warning(f"POST /registros/{id_registro}/documentos/ - Archivo inválido: {error_msg}")
            return Response(
                {"detail": error_msg},
                status=status.HTTP_400_BAD_REQUEST,
            )

        tipo_documento = request.data.get("tipo_documento")
        if not tipo_documento:
            return Response(
                {"detail": "Se requiere el campo 'tipo_documento'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Validar tipo de documento
        valid_tipos = [choice[0] for choice in RegistroDocumento.TIPO_CHOICES]
        if tipo_documento not in valid_tipos:
            return Response(
                {"detail": f"Tipo de documento inválido. Debe ser uno de: {', '.join(valid_tipos)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            # Guardar el archivo
            subdir = f"registros/{id_registro}/documentos"
            file_path = _save_uploaded_file(uploaded_file, subdir)

            # Crear el registro del documento
            documento = RegistroDocumento.objects.create(
                id_registro=id_registro,
                tipo_documento=tipo_documento,
                file_path=file_path,
                original_name=uploaded_file.name,
            )

            # Crear log de auditoría
            RegistroAuditLog.objects.create(
                id_registro=id_registro,
                usuario=request.user.username if request.user.is_authenticated else 'anonymous',
                accion=RegistroAuditLog.ACCION_UPDATE,
                campo_modificado='documento_subido',
                valor_nuevo=f"Tipo: {tipo_documento}, Archivo: {uploaded_file.name}",
                ip_address=request.META.get('REMOTE_ADDR'),
                user_agent=request.META.get('HTTP_USER_AGENT', '')[:500]
            )

            logger.info(f"POST /registros/{id_registro}/documentos/ - Documento subido: {tipo_documento} - {uploaded_file.name}")

            serializer = RegistroDocumentoSerializer(documento, context={'request': request})
            return Response(serializer.data, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            logger.error(f"POST /registros/{id_registro}/documentos/ - Error: {str(e)}")
            return Response(
                {"detail": f"Error al guardar el documento: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    def delete(self, request, id_registro: int, *args, **kwargs):
        """Elimina un documento específico."""
        documento_id = request.data.get("documento_id")
        if not documento_id:
            return Response(
                {"detail": "Se requiere el campo 'documento_id'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            documento = RegistroDocumento.objects.get(
                id=documento_id,
                id_registro=id_registro
            )
        except RegistroDocumento.DoesNotExist:
            return Response(
                {"detail": "Documento no encontrado."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Eliminar el archivo físico
        file_full_path = os.path.join(settings.MEDIA_ROOT, documento.file_path)
        if os.path.exists(file_full_path):
            try:
                os.remove(file_full_path)
            except Exception as e:
                print(f"Error al eliminar archivo: {e}")

        documento.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class LegacyInscripcionListCreateView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request, *args, **kwargs):
        """Lista inscripciones con filtros opcionales por rut_usuario, rut_empresa y codigo_curso."""

        queryset = LegacyInscripcion.objects.all()

        rut_usuario = request.query_params.get("rut_usuario")
        rut_empresa = request.query_params.get("rut_empresa")
        codigo_curso = request.query_params.get("codigo_curso")

        if rut_usuario:
            queryset = queryset.filter(rut_usuario=rut_usuario)
        if rut_empresa:
            queryset = queryset.filter(rut_empresa=rut_empresa)
        if codigo_curso:
            try:
                codigo_int = int(codigo_curso)
            except ValueError:
                return Response(
                    {"detail": "codigo_curso debe ser un entero válido."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            queryset = queryset.filter(codigo_curso=codigo_int)

        paginator = StandardResultsSetPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        serializer = LegacyInscripcionSerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)

    def post(self, request, *args, **kwargs):
        import logging
        from django.db import connection, transaction
        logger = logging.getLogger(__name__)
        
        logger.info(f"POST /inscripciones/ - Request data: {request.data}")
        print(f"DEBUG POST /inscripciones/ - Request data: {request.data}")
        
        # Validar datos manualmente
        rut_usuario = request.data.get('rut_usuario')
        codigo_curso = request.data.get('codigo_curso')
        rut_empresa = request.data.get('rut_empresa')
        diplomas = request.data.get('diplomas', '')
        credencial = request.data.get('credencial', '')
        
        errors = {}
        
        if not rut_usuario:
            errors['rut_usuario'] = 'Este campo es requerido.'
        if not codigo_curso:
            errors['codigo_curso'] = 'Este campo es requerido.'
        if not rut_empresa:
            errors['rut_empresa'] = 'Este campo es requerido.'
        
        # Verificar si el usuario y participante existen, si no, crearlos
        usuario_creado = False
        participante_creado = False
        
        with connection.cursor() as cursor:
            # Verificar si el usuario existe
            cursor.execute("SELECT rut_usuario FROM usuario WHERE rut_usuario = %s", [rut_usuario])
            usuario_existe = cursor.fetchone() is not None
            
            # Verificar si el participante existe
            cursor.execute("SELECT rut_usuario FROM participante WHERE rut_usuario = %s", [rut_usuario])
            participante_existe = cursor.fetchone() is not None
            
            # Si el usuario no existe, crearlo
            if not usuario_existe:
                logger.info(f"POST /inscripciones/ - Usuario {rut_usuario} no existe, creando automáticamente")
                
                nombres = request.data.get('nombres', 'Usuario')
                apellidos = request.data.get('apellidos', 'Temporal')
                correo = request.data.get('correo', '')
                telefono = request.data.get('telefono', '')
                contrasena = request.data.get('contrasena', 'temporal123')
                
                if nombres == 'Usuario' and apellidos == 'Temporal':
                    nombres = f'Usuario {rut_usuario}'
                    apellidos = 'Temporal'
                
                try:
                    with transaction.atomic():
                        cursor.execute("""
                            INSERT INTO usuario (rut_usuario, contrasena, nombres, apellidos, telefono, correo, id_tipo_usuario)
                            VALUES (%s, %s, %s, %s, %s, %s, 3)
                        """, [rut_usuario, contrasena, nombres, apellidos, telefono, correo])
                        
                        usuario_creado = True
                        logger.info(f"POST /inscripciones/ - Usuario {rut_usuario} creado automáticamente")
                except Exception as e:
                    logger.error(f"POST /inscripciones/ - Error al crear usuario automáticamente: {str(e)}")
                    errors['rut_usuario'] = [f'No existe un usuario registrado con este RUT y no se pudo crear automáticamente: {str(e)}']
            
            # Si el participante no existe, crearlo
            if not participante_existe and not errors:
                logger.info(f"POST /inscripciones/ - Participante {rut_usuario} no existe, creando automáticamente")
                
                try:
                    with transaction.atomic():
                        cursor.execute("""
                            INSERT INTO participante (rut_usuario)
                            VALUES (%s)
                        """, [rut_usuario])
                        
                        participante_creado = True
                        logger.info(f"POST /inscripciones/ - Participante {rut_usuario} creado automáticamente")
                except Exception as e:
                    logger.error(f"POST /inscripciones/ - Error al crear participante automáticamente: {str(e)}")
                    errors['rut_usuario'] = [f'No existe un participante registrado con este RUT y no se pudo crear automáticamente: {str(e)}']
        
        # Verificar si la inscripción ya existe
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT rut_usuario FROM inscripcion 
                WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
            """, [rut_usuario, codigo_curso, rut_empresa])
            if cursor.fetchone():
                errors['rut_usuario'] = ['Ya existe legacy inscripcion con este rut usuario.']
            
        if errors:
            logger.error(f"POST /inscripciones/ - Validation errors: {errors}")
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            with transaction.atomic():
                with connection.cursor() as cursor:
                    cursor.execute("""
                        INSERT INTO inscripcion (rut_usuario, codigo_curso, rut_empresa, diplomas, credencial)
                        VALUES (%s, %s, %s, %s, %s)
                    """, [rut_usuario, codigo_curso, rut_empresa, diplomas, credencial])
                
                logger.info(f"POST /inscripciones/ - Inscripción creada exitosamente")
                
                return Response({
                    'rut_usuario': rut_usuario,
                    'codigo_curso': codigo_curso,
                    'rut_empresa': rut_empresa,
                    'diplomas': diplomas,
                    'credencial': credencial
                }, status=status.HTTP_201_CREATED)
                
        except Exception as e:
            logger.error(f"POST /inscripciones/ - Error: {str(e)}")
            return Response(
                {'detail': f'Error al crear inscripción: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )


class LegacyInscripcionDetailView(APIView):
    permission_classes = [IsAdmin]

    def get_object(self, rut_usuario: str, codigo_curso: int, rut_empresa: str) -> LegacyInscripcion:
        try:
            return LegacyInscripcion.objects.get(
                rut_usuario=rut_usuario,
                codigo_curso=codigo_curso,
                rut_empresa=rut_empresa,
            )
        except LegacyInscripcion.DoesNotExist as exc:
            raise Http404 from exc

    def get(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        inscripcion = self.get_object(rut_usuario, codigo_curso, rut_empresa)
        serializer = LegacyInscripcionSerializer(inscripcion)
        return Response(serializer.data)

    def patch(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        inscripcion = self.get_object(rut_usuario, codigo_curso, rut_empresa)
        serializer = LegacyInscripcionSerializer(
            inscripcion, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)

        LegacyInscripcion.objects.filter(
            rut_usuario=rut_usuario,
            codigo_curso=codigo_curso,
            rut_empresa=rut_empresa,
        ).update(**serializer.validated_data)

        refreshed = self.get_object(rut_usuario, codigo_curso, rut_empresa)
        out_serializer = LegacyInscripcionSerializer(refreshed)
        return Response(out_serializer.data)

    def delete(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        deleted, _ = LegacyInscripcion.objects.filter(
            rut_usuario=rut_usuario,
            codigo_curso=codigo_curso,
            rut_empresa=rut_empresa,
        ).delete()
        if deleted == 0:
            raise Http404
        return Response(status=status.HTTP_204_NO_CONTENT)


class InscripcionParticipanteListView(APIView):
    """Endpoint de solo lectura para listar inscripciones con datos enriquecidos.

    Combina:
    - inscripcion (rut_usuario, codigo_curso, rut_empresa, diplomas, credencial)
    - usuario (nombres, apellidos, correo, telefono)
    - version_curso + curso (nombre_curso, codigo_sence, fechas)
    - empresa (razon_social)

    Control de acceso por rol:
    - ADMIN: ve todas las inscripciones
    - EMPRESA: solo las inscripciones de las empresas donde es representante legal
    - PARTICIPANTE: solo sus propias inscripciones
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        import logging
        logger = logging.getLogger(__name__)

        # ─── 1. Leer token y determinar rol ───────────────────────────────────
        token = getattr(request, "auth", None)
        role = None
        rut_claim = None

        if token is not None and hasattr(token, "get"):
            role = token.get("role", None)
            rut_claim = token.get("rut_usuario", None)

        # ─── 2. Leer parámetros de querystring ────────────────────────────────
        qs_rut_usuario = request.query_params.get("rut_usuario")
        qs_rut_empresa = request.query_params.get("rut_empresa")
        qs_codigo_curso = request.query_params.get("codigo_curso")

        # ─── 3. Validar codigo_curso si se proporcionó ────────────────────────
        if qs_codigo_curso:
            try:
                qs_codigo_curso = int(qs_codigo_curso)
            except ValueError:
                return Response(
                    {"detail": "codigo_curso debe ser un entero válido."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        # ─── 4. Construir filtros de seguridad según rol ──────────────────────
        # empresa_ruts_permitidos: conjunto de rut_empresa que el usuario puede ver.
        # None significa "sin restricción de empresa" (solo ADMIN).
        empresa_ruts_permitidos = None  # ADMIN: sin restricción

        if role == "EMPRESA" and rut_claim:
            rut_digits = rut_claim.replace(".", "").replace("-", "").upper()

            empresa_ruts_permitidos = list(
                LegacyEmpresa.objects.annotate(
                    rut_rep_digits_db=Upper(
                        Replace(
                            Replace("rut_usuario_representante", Value("."), Value("")),
                            Value("-"),
                            Value(""),
                        )
                    )
                )
                .filter(rut_rep_digits_db=rut_digits)
                .values_list("rut_empresa", flat=True)
            )

            logger.info(
                f"GET /inscripciones/participantes/ - EMPRESA {rut_claim} → "
                f"empresas_permitidas={empresa_ruts_permitidos}"
            )

            # Si no tiene empresas asignadas → devolver lista vacía (no filtrar todo)
            if not empresa_ruts_permitidos:
                logger.warning(
                    f"GET /inscripciones/participantes/ - EMPRESA {rut_claim} "
                    f"sin empresas asignadas. Retornando lista vacía."
                )
                return Response([], status=status.HTTP_200_OK)

            # Si el querystring pide una empresa concreta, validar que le pertenezca
            if qs_rut_empresa and qs_rut_empresa not in empresa_ruts_permitidos:
                return Response(
                    {"detail": "No autorizado para consultar esta empresa."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        elif role == "PARTICIPANTE" and rut_claim:
            # PARTICIPANTE solo puede ver sus propias inscripciones;
            # ignorar cualquier rut_usuario que venga en el querystring.
            qs_rut_usuario = rut_claim  # forzar a sus propios datos

        elif role not in ("ADMIN",):
            # Rol desconocido o sin autenticación → 403
            return Response(
                {"detail": "No autorizado."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # ─── 5. Construir la query SQL con todos los filtros en una sola pasada ─
        query = """
            SELECT rut_usuario, codigo_curso, rut_empresa, diplomas, credencial
            FROM inscripcion
            WHERE 1=1
        """
        params: list = []

        # Filtro de rut_usuario (querystring, ya normalizado para PARTICIPANTE)
        if qs_rut_usuario:
            rut_digits = qs_rut_usuario.replace(".", "").replace("-", "")
            query += " AND REPLACE(REPLACE(rut_usuario, '.', ''), '-', '') = %s"
            params.append(rut_digits)

        # Filtro de codigo_curso
        if qs_codigo_curso:
            query += " AND codigo_curso = %s"
            params.append(qs_codigo_curso)

        # Filtro de empresa
        if qs_rut_empresa:
            # El querystring ya fue validado contra empresa_ruts_permitidos arriba
            query += " AND rut_empresa = %s"
            params.append(qs_rut_empresa)
        elif empresa_ruts_permitidos is not None:
            # EMPRESA sin filtro explícito → restringir a sus empresas
            placeholders = ",".join(["%s"] * len(empresa_ruts_permitidos))
            query += f" AND rut_empresa IN ({placeholders})"
            params.extend(empresa_ruts_permitidos)
        # else: ADMIN sin qs_rut_empresa → sin filtro de empresa (ve todo)

        # ─── 6. Ejecutar la consulta UNA SOLA VEZ ─────────────────────────────
        try:
            from django.db import connection

            with connection.cursor() as cursor:
                cursor.execute(query, params)
                columns = [col[0] for col in cursor.description]
                raw_rows = cursor.fetchall()

            inscripciones = [dict(zip(columns, row)) for row in raw_rows]

            logger.info(
                f"GET /inscripciones/participantes/ - role={role} "
                f"→ {len(inscripciones)} inscripciones"
            )

        except Exception as e:
            logger.error(f"Error en consulta SQL de inscripciones: {str(e)}")
            return Response(
                {"detail": f"Error en consulta: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        # ─── 7. Construir payload enriquecido ─────────────────────────────────
        if not inscripciones:
            return Response([], status=status.HTTP_200_OK)

        try:
            rut_usuarios = {i["rut_usuario"] for i in inscripciones}
            codigos_curso = {i["codigo_curso"] for i in inscripciones}
            ruts_empresas = {i["rut_empresa"] for i in inscripciones}

            usuarios = {
                u.rut_usuario: u
                for u in LegacyUsuario.objects.filter(rut_usuario__in=rut_usuarios)
            }

            versiones = {
                v.codigo_curso: v
                for v in LegacyVersionCurso.objects.select_related("curso__categoria").filter(
                    codigo_curso__in=codigos_curso
                )
            }

            empresas = {
                e.rut_empresa: e
                for e in LegacyEmpresa.objects.filter(rut_empresa__in=ruts_empresas)
            }

            cliente_ids = {
                e.cliente_id
                for e in empresas.values()
                if getattr(e, "cliente_id", None) is not None
            }

            clientes = {
                c.cliente_id: c
                for c in LegacyCliente.objects.filter(cliente_id__in=cliente_ids)
            }

            payload = []
            for ins in inscripciones:
                usuario = usuarios.get(ins["rut_usuario"])
                version = versiones.get(ins["codigo_curso"])
                curso = getattr(version, "curso", None)
                empresa = empresas.get(ins["rut_empresa"])
                cliente = None
                if empresa is not None and getattr(empresa, "cliente_id", None) is not None:
                    cliente = clientes.get(empresa.cliente_id)

                payload.append(
                    {
                        "rut_usuario": ins["rut_usuario"],
                        "nombres": getattr(usuario, "nombres", ""),
                        "apellidos": getattr(usuario, "apellidos", ""),
                        "correo": getattr(usuario, "correo", ""),
                        "telefono": getattr(usuario, "telefono", ""),
                        "codigo_curso": ins["codigo_curso"],
                        "nombre_curso": getattr(curso, "nombre_curso", ""),
                        "codigo_sence": getattr(curso, "codigo_sence", None),
                        "fecha_inicio": getattr(version, "fecha_inicio", None),
                        "fecha_fin": getattr(version, "fecha_fin", None),
                        "rut_empresa": ins["rut_empresa"],
                        "razon_social": getattr(empresa, "razon_social", ""),
                        "cliente_id": getattr(empresa, "cliente_id", None),
                        "cliente_nombre": getattr(cliente, "nombre_cliente", None),
                        "diplomas": _build_file_url(request, ins["diplomas"]),
                        "credencial": _build_file_url(request, ins["credencial"]),
                        "propuesta_curso": _build_file_url(
                            request,
                            getattr(curso, "propuesta_curso", None),
                        ),
                        "informe_cierre": _build_file_url(
                            request,
                            getattr(version, "informe_cierre", None),
                        ),
                    }
                )

            return Response(payload, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error en construcción de payload: {str(e)}")
            return Response(
                {"detail": f"Error en construcción de datos: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class InscripcionDiplomaUploadView(APIView):
    """Subir/Actualizar diploma asociado a una inscripción."""

    permission_classes = [IsAdminOrReadOnly]

    def post(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            inscripcion = LegacyInscripcion.objects.get(
                rut_usuario=rut_usuario,
                codigo_curso=codigo_curso,
                rut_empresa=rut_empresa,
            )
        except LegacyInscripcion.DoesNotExist as exc:
            raise Http404 from exc

        relative_path = _save_uploaded_file(file_obj, "inscripciones/diplomas")
        inscripcion.diplomas = relative_path
        inscripcion.save(update_fields=["diplomas"])

        file_url = _build_file_url(request, relative_path)
        return Response({"file_url": file_url}, status=status.HTTP_201_CREATED)

    def put(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        return self._handle_file_upload(request, rut_usuario, codigo_curso, rut_empresa, "diplomas", is_update=True)

    def patch(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        return self._handle_file_upload(request, rut_usuario, codigo_curso, rut_empresa, "diplomas", is_update=True)

    def _handle_file_upload(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, field_name: str, is_update: bool = False):
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            inscripcion = LegacyInscripcion.objects.get(
                rut_usuario=rut_usuario,
                codigo_curso=codigo_curso,
                rut_empresa=rut_empresa,
            )
        except LegacyInscripcion.DoesNotExist as exc:
            raise Http404 from exc

        if is_update:
            old_file_path = getattr(inscripcion, field_name, None)
            if old_file_path:
                full_old_path = os.path.join(settings.MEDIA_ROOT, old_file_path)
                if os.path.exists(full_old_path):
                    try:
                        os.remove(full_old_path)
                    except OSError:
                        pass

        subdir = "inscripciones/diplomas" if field_name == "diplomas" else "inscripciones/credenciales"
        relative_path = _save_uploaded_file(file_obj, subdir)

        setattr(inscripcion, field_name, relative_path)
        inscripcion.save(update_fields=[field_name])

        file_url = _build_file_url(request, relative_path)
        status_code = status.HTTP_200_OK if is_update else status.HTTP_201_CREATED
        message = f"{field_name.title()} actualizado correctamente" if is_update else f"{field_name.title()} subido correctamente"
        return Response({"file_url": file_url, "message": message}, status=status_code)


class InscripcionCredencialUploadView(APIView):
    """Subir/Actualizar credencial asociada a una inscripción."""

    permission_classes = [IsAdminOrReadOnly]

    def post(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            inscripcion = LegacyInscripcion.objects.get(
                rut_usuario=rut_usuario,
                codigo_curso=codigo_curso,
                rut_empresa=rut_empresa,
            )
        except LegacyInscripcion.DoesNotExist as exc:
            raise Http404 from exc

        relative_path = _save_uploaded_file(file_obj, "inscripciones/credenciales")
        inscripcion.credencial = relative_path
        inscripcion.save(update_fields=["credencial"])

        file_url = _build_file_url(request, relative_path)
        return Response({"file_url": file_url}, status=status.HTTP_201_CREATED)

    def put(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        return self._handle_file_upload(request, rut_usuario, codigo_curso, rut_empresa, "credencial", is_update=True)

    def patch(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, *args, **kwargs):
        return self._handle_file_upload(request, rut_usuario, codigo_curso, rut_empresa, "credencial", is_update=True)

    def _handle_file_upload(self, request, rut_usuario: str, codigo_curso: int, rut_empresa: str, field_name: str, is_update: bool = False):
        file_obj = request.FILES.get("file")
        if file_obj is None:
            return Response(
                {"detail": "Se requiere un archivo en el campo 'file'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            inscripcion = LegacyInscripcion.objects.get(
                rut_usuario=rut_usuario,
                codigo_curso=codigo_curso,
                rut_empresa=rut_empresa,
            )
        except LegacyInscripcion.DoesNotExist as exc:
            raise Http404 from exc

        if is_update:
            old_file_path = getattr(inscripcion, field_name, None)
            if old_file_path:
                full_old_path = os.path.join(settings.MEDIA_ROOT, old_file_path)
                if os.path.exists(full_old_path):
                    try:
                        os.remove(full_old_path)
                    except OSError:
                        pass

        subdir = "inscripciones/diplomas" if field_name == "diplomas" else "inscripciones/credenciales"
        relative_path = _save_uploaded_file(file_obj, subdir)

        setattr(inscripcion, field_name, relative_path)
        inscripcion.save(update_fields=[field_name])

        file_url = _build_file_url(request, relative_path)
        status_code = status.HTTP_200_OK if is_update else status.HTTP_201_CREATED
        message = f"{field_name.title()} actualizado correctamente" if is_update else f"{field_name.title()} subido correctamente"
        return Response({"file_url": file_url, "message": message}, status=status_code)


class RegistroExportView(APIView):
    """Endpoint para exportar datos de registros en diferentes formatos."""
    permission_classes = [IsAdmin]

    def get(self, request, *args, **kwargs):
        import logging
        import csv
        from django.http import HttpResponse
        from datetime import datetime
        logger = logging.getLogger(__name__)
        
        formato = request.query_params.get('formato', 'csv')
        estado_curso = request.query_params.get('estado_curso', None)
        estado_pago = request.query_params.get('estado_pago', None)
        fecha_inicio = request.query_params.get('fecha_inicio', None)
        fecha_fin = request.query_params.get('fecha_fin', None)
        
        queryset = LegacyRegistro.objects.all()
        
        if estado_curso:
            queryset = queryset.filter(estado_curso=estado_curso)
        if estado_pago:
            queryset = queryset.filter(estado_pago=estado_pago)
        if fecha_inicio:
            queryset = queryset.filter(fecha_inicio__gte=fecha_inicio)
        if fecha_fin:
            queryset = queryset.filter(fecha_fin__lte=fecha_fin)
        
        queryset = queryset.order_by('-id_registro')
        
        logger.info(f"GET /registros/export/ - User: {request.user} - Formato: {formato} - Total: {queryset.count()} registros")
        
        if formato == 'csv':
            return self._export_csv(queryset, request)
        elif formato == 'excel':
            return self._export_excel(queryset, request)
        elif formato == 'pdf':
            return self._export_pdf(queryset, request)
        else:
            return Response({'error': 'Formato no soportado. Use csv, excel o pdf'}, status=400)
    
    def _export_csv(self, queryset, request):
        import csv
        from django.http import HttpResponse
        from datetime import datetime
        
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="registros_{datetime.now().strftime("%Y%m%d_%H%M%S")}.csv"'
        
        writer = csv.writer(response)
        writer.writerow([
            'ID Registro', 'Empresa', 'RUT', 'Curso', 'Código Curso', 'Código SENCE',
            'Modalidad', 'Fecha Inicio', 'Fecha Fin', 'Participantes', 'Asistentes',
            'Estado Curso', 'Estado Pago', 'Total Facturado', 'Facturación OTIC',
            'Facturación Empresa', 'Orden Compra', 'Número Factura'
        ])
        
        for registro in queryset:
            writer.writerow([
                registro.id_registro, registro.razon_social or '',
                registro.rut_empresa or '', registro.nombre_curso or '',
                registro.codigo_curso or '', registro.codigo_sence or '',
                registro.modalidad or '', registro.fecha_inicio or '',
                registro.fecha_fin or '', registro.num_participantes or 0,
                registro.num_participantes_asist or 0, registro.estado_curso or '',
                registro.estado_pago or '', registro.total_facturado or 0,
                registro.facturacion_otic or 0, registro.facturacion_costo_empresa or 0,
                registro.orden_compra or '', registro.numero_factura or ''
            ])
        
        return response
    
    def _export_excel(self, queryset, request):
        return Response({'message': 'Exportación Excel en desarrollo'}, status=501)
    
    def _export_pdf(self, queryset, request):
        return Response({'message': 'Exportación PDF en desarrollo'}, status=501)


class RegistroEstadisticasView(APIView):
    """Endpoint para obtener estadísticas detalladas de registros."""
    permission_classes = [IsAdmin]

    def get(self, request, *args, **kwargs):
        import logging
        from django.db.models import Count, Sum, Avg
        logger = logging.getLogger(__name__)
        
        total_registros = LegacyRegistro.objects.count()
        
        por_estado_curso = LegacyRegistro.objects.values('estado_curso').annotate(
            cantidad=Count('id_registro')
        ).order_by('-cantidad')
        
        por_estado_pago = LegacyRegistro.objects.values('estado_pago').annotate(
            cantidad=Count('id_registro')
        ).order_by('-cantidad')
        
        por_modalidad = LegacyRegistro.objects.values('modalidad').annotate(
            cantidad=Count('id_registro')
        ).order_by('-cantidad')
        
        financieras = LegacyRegistro.objects.aggregate(
            total_facturado=Sum('total_facturado'),
            total_otic=Sum('facturacion_otic'),
            total_empresa=Sum('facturacion_costo_empresa'),
            promedio_participantes=Avg('num_participantes')
        )
        
        logger.info(f"GET /registros/estadisticas/ - User: {request.user}")
        
        response_data = {
            'generales': {
                'total_registros': total_registros,
                'total_facturado': financieras['total_facturado'] or 0,
                'promedio_participantes': financieras['promedio_participantes'] or 0
            },
            'por_estado_curso': list(por_estado_curso),
            'por_estado_pago': list(por_estado_pago),
            'por_modalidad': list(por_modalidad),
            'financieras': financieras
        }
        
        return Response(response_data)


class ParticipanteConInscripcionCreateView(APIView):
    """Endpoint transaccional para crear participante e inscripción de forma atómica."""
    permission_classes = [IsAdmin]

    @transaction.atomic
    def post(self, request, *args, **kwargs):
        participante_data = request.data.get('participante', {})
        inscripcion_data = request.data.get('inscripcion', {})

        if not participante_data or not inscripcion_data:
            return Response(
                {"detail": "Se requieren datos de 'participante' e 'inscripcion'."},
                status=status.HTTP_400_BAD_REQUEST
            )

        participante_data = dict(participante_data)
        participante_data['id_tipo_usuario'] = 3

        codigo_curso = inscripcion_data.get('codigo_curso')
        if not codigo_curso:
            return Response(
                {"detail": "Se requiere 'codigo_curso' en inscripcion."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            version_curso = LegacyVersionCurso.objects.get(codigo_curso=codigo_curso)
        except LegacyVersionCurso.DoesNotExist:
            return Response(
                {"detail": f"No existe el curso con código {codigo_curso}."},
                status=status.HTTP_400_BAD_REQUEST
            )

        rut_empresa = inscripcion_data.get('rut_empresa')
        if not rut_empresa:
            return Response(
                {"detail": "Se requiere 'rut_empresa' en inscripcion."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            empresa = LegacyEmpresa.objects.get(rut_empresa=rut_empresa)
        except LegacyEmpresa.DoesNotExist:
            return Response(
                {"detail": f"No existe la empresa con RUT {rut_empresa}."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            usuario_serializer = LegacyUsuarioSerializer(data=participante_data)
            usuario_serializer.is_valid(raise_exception=True)
            usuario = usuario_serializer.save()

            inscripcion_data['rut_usuario'] = usuario.rut_usuario
            inscripcion_serializer = LegacyInscripcionSerializer(data=inscripcion_data)
            inscripcion_serializer.is_valid(raise_exception=True)
            inscripcion = inscripcion_serializer.save()

            return Response(
                {
                    "participante": LegacyUsuarioSerializer(usuario).data,
                    "inscripcion": LegacyInscripcionSerializer(inscripcion).data,
                    "message": "Participante e inscripción creados exitosamente."
                },
                status=status.HTTP_201_CREATED
            )

        except Exception as e:
            return Response(
                {"detail": f"Error al crear participante e inscripción: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST
            )
