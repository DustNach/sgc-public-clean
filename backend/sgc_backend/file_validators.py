# author: Javier Ignacio Loncon Barria
"""
Validadores de seguridad para archivos subidos.
"""
from django.core.exceptions import ValidationError
from django.utils.translation import gettext as _


# Tipos MIME permitidos para archivos
ALLOWED_MIME_TYPES = {
    'application/pdf': ['.pdf'],
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/gif': ['.gif'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'application/msword': ['.doc'],
    'application/vnd.ms-excel': ['.xls'],
}

# Tamaño máximo de archivo: 10MB
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB en bytes


def validate_file_extension(value):
    """
    Valida que la extensión del archivo sea permitida.
    """
    import os
    
    ext = os.path.splitext(value.name)[1].lower()
    
    valid_extensions = []
    for extensions in ALLOWED_MIME_TYPES.values():
        valid_extensions.extend(extensions)
    
    if ext not in valid_extensions:
        raise ValidationError(
            _(f'Tipo de archivo no permitido. Extensiones permitidas: {", ".join(valid_extensions)}'),
            code='invalid_extension',
        )


def validate_file_size(value):
    """
    Valida que el tamaño del archivo no exceda el límite.
    """
    if value.size > MAX_FILE_SIZE:
        raise ValidationError(
            _(f'El archivo es demasiado grande. Tamaño máximo: {MAX_FILE_SIZE / (1024*1024):.0f}MB'),
            code='file_too_large',
        )


def validate_file_mime_type(value):
    """
    Valida el tipo MIME del archivo.
    Requiere python-magic instalado para validación real.
    """
    try:
        import magic
        
        # Leer los primeros 2048 bytes para determinar el tipo MIME
        file_mime = magic.from_buffer(value.read(2048), mime=True)
        value.seek(0)  # Resetear el puntero del archivo
        
        if file_mime not in ALLOWED_MIME_TYPES:
            raise ValidationError(
                _(f'Tipo de archivo no permitido: {file_mime}'),
                code='invalid_mime_type',
            )
    except ImportError:
        # CRÍTICO: python-magic es obligatorio para seguridad
        raise ValidationError(
            _('Error de seguridad: El módulo python-magic no está instalado. '
              'Contacte al administrador del sistema.'),
            code='security_module_missing',
        )


def validate_uploaded_file(value):
    """
    Validación completa de archivo subido.
    Combina validación de extensión, tamaño y tipo MIME.
    """
    validate_file_extension(value)
    validate_file_size(value)
    validate_file_mime_type(value)  # Ahora es obligatorio
    
    return value
