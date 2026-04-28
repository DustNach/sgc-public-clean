from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.db import connection
import os
import logging

logger = logging.getLogger(__name__)

class CredencialManagementView(APIView):
    """
    Vista para gestionar credenciales de inscripciones.
    Permite eliminar y actualizar archivos de credenciales.
    """
    
    def delete(self, request, rut_usuario, codigo_curso, rut_empresa):
        """
        Eliminar la credencial de una inscripción específica.
        
        Args:
            rut_usuario: RUT del usuario
            codigo_curso: Código del curso
            rut_empresa: RUT de la empresa
            
        Returns:
            Response con el resultado de la operación
        """
        try:
            # 1. Verificar que la inscripción existe
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT credencial
                    FROM inscripcion
                    WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
                """, [rut_usuario, codigo_curso, rut_empresa])
                
                result = cursor.fetchone()
                
                if not result:
                    return Response({
                        'success': False,
                        'message': 'Inscripción no encontrada',
                        'code': 'inscription_not_found'
                    }, status=status.HTTP_404_NOT_FOUND)
                
                credencial_path = result[0]
                
                if not credencial_path:
                    return Response({
                        'success': False,
                        'message': 'La inscripción no tiene credencial asociada',
                        'code': 'no_credencial'
                    }, status=status.HTTP_400_BAD_REQUEST)
                
                # 2. Eliminar el archivo físico
                full_path = f"/app/media/{credencial_path}"
                archivo_eliminado = False
                
                if os.path.exists(full_path):
                    try:
                        os.remove(full_path)
                        archivo_eliminado = True
                        logger.info(f"Credencial eliminada: {full_path}")
                    except Exception as e:
                        logger.error(f"Error eliminando archivo {full_path}: {e}")
                        return Response({
                            'success': False,
                            'message': f'Error eliminando el archivo: {str(e)}',
                            'code': 'file_delete_error'
                        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                else:
                    logger.warning(f"Archivo no encontrado: {full_path}")
                
                # 3. Limpiar la referencia en la base de datos
                cursor.execute("""
                    UPDATE inscripcion
                    SET credencial = NULL
                    WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
                """, [rut_usuario, codigo_curso, rut_empresa])
                
                # 4. Retornar resultado
                return Response({
                    'success': True,
                    'message': 'Credencial eliminada exitosamente',
                    'data': {
                        'rut_usuario': rut_usuario,
                        'codigo_curso': codigo_curso,
                        'rut_empresa': rut_empresa,
                        'archivo_eliminado': archivo_eliminado,
                        'credencial_path': credencial_path
                    },
                    'code': 'credencial_deleted'
                }, status=status.HTTP_200_OK)
                
        except Exception as e:
            logger.error(f"Error en eliminación de credencial: {e}")
            return Response({
                'success': False,
                'message': 'Error interno del servidor',
                'code': 'internal_error',
                'details': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def put(self, request, rut_usuario, codigo_curso, rut_empresa):
        """
        Actualizar/Reemplazar la credencial de una inscripción.
        
        Args:
            rut_usuario: RUT del usuario
            codigo_curso: Código del curso
            rut_empresa: RUT de la empresa
            
        Returns:
            Response con el resultado de la operación
        """
        try:
            # Verificar que se envíe un archivo
            if 'credencial' not in request.FILES:
                return Response({
                    'success': False,
                    'message': 'No se envió ningún archivo',
                    'code': 'no_file'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            archivo = request.FILES['credencial']
            
            # Validar tipo de archivo
            if not archivo.name.lower().endswith('.pdf'):
                return Response({
                    'success': False,
                    'message': 'El archivo debe ser un PDF',
                    'code': 'invalid_file_type'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # 1. Eliminar credencial anterior si existe
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT credencial
                    FROM inscripcion
                    WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
                """, [rut_usuario, codigo_curso, rut_empresa])
                
                result = cursor.fetchone()
                
                if not result:
                    return Response({
                        'success': False,
                        'message': 'Inscripción no encontrada',
                        'code': 'inscription_not_found'
                    }, status=status.HTTP_404_NOT_FOUND)
                
                credencial_anterior = result[0]
                
                # Eliminar archivo anterior si existe
                if credencial_anterior:
                    full_path_anterior = f"/app/media/{credencial_anterior}"
                    if os.path.exists(full_path_anterior):
                        os.remove(full_path_anterior)
                        logger.info(f"Credencial anterior eliminada: {full_path_anterior}")
                
                # 2. Guardar nuevo archivo
                from django.core.files.storage import default_storage
                from django.core.files.base import ContentFile
                import uuid
                
                # Generar nombre único
                nombre_archivo = f"inscripciones/credenciales/{uuid.uuid4()}_{archivo.name}"
                
                # Guardar archivo
                path = default_storage.save(nombre_archivo, ContentFile(archivo.read()))
                
                # 3. Actualizar base de datos
                cursor.execute("""
                    UPDATE inscripcion
                    SET credencial = %s
                    WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
                """, [path, rut_usuario, codigo_curso, rut_empresa])
                
                return Response({
                    'success': True,
                    'message': 'Credencial actualizada exitosamente',
                    'data': {
                        'rut_usuario': rut_usuario,
                        'codigo_curso': codigo_curso,
                        'rut_empresa': rut_empresa,
                        'nueva_credencial': path,
                        'credencial_anterior': credencial_anterior
                    },
                    'code': 'credencial_updated'
                }, status=status.HTTP_200_OK)
                
        except Exception as e:
            logger.error(f"Error en actualización de credencial: {e}")
            return Response({
                'success': False,
                'message': 'Error interno del servidor',
                'code': 'internal_error',
                'details': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    def get(self, request, rut_usuario, codigo_curso, rut_empresa):
        """
        Obtener información de la credencial de una inscripción.
        
        Args:
            rut_usuario: RUT del usuario
            codigo_curso: Código del curso
            rut_empresa: RUT de la empresa
            
        Returns:
            Response con la información de la credencial
        """
        try:
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT credencial
                    FROM inscripcion
                    WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
                """, [rut_usuario, codigo_curso, rut_empresa])
                
                result = cursor.fetchone()
                
                if not result:
                    return Response({
                        'success': False,
                        'message': 'Inscripción no encontrada',
                        'code': 'inscription_not_found'
                    }, status=status.HTTP_404_NOT_FOUND)
                
                credencial_path = result[0]
                
                if not credencial_path:
                    return Response({
                        'success': True,
                        'message': 'La inscripción no tiene credencial asociada',
                        'data': {
                            'rut_usuario': rut_usuario,
                            'codigo_curso': codigo_curso,
                            'rut_empresa': rut_empresa,
                            'tiene_credencial': False,
                            'credencial_path': None
                        },
                        'code': 'no_credencial'
                    }, status=status.HTTP_200_OK)
                
                # Verificar si el archivo existe
                full_path = f"/app/media/{credencial_path}"
                archivo_existe = os.path.exists(full_path)
                
                # Obtener información del archivo
                file_info = {}
                if archivo_existe:
                    stat = os.stat(full_path)
                    file_info = {
                        'size': stat.st_size,
                        'modified': stat.st_mtime,
                        'name': os.path.basename(credencial_path)
                    }
                
                return Response({
                    'success': True,
                    'message': 'Información de credencial obtenida',
                    'data': {
                        'rut_usuario': rut_usuario,
                        'codigo_curso': codigo_curso,
                        'rut_empresa': rut_empresa,
                        'tiene_credencial': True,
                        'credencial_path': credencial_path,
                        'archivo_existe': archivo_existe,
                        'file_info': file_info
                    },
                    'code': 'credencial_info'
                }, status=status.HTTP_200_OK)
                
        except Exception as e:
            logger.error(f"Error obteniendo información de credencial: {e}")
            return Response({
                'success': False,
                'message': 'Error interno del servidor',
                'code': 'internal_error',
                'details': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
