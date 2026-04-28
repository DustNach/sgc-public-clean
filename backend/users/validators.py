# author: Javier Ignacio Loncon Barria
"""
Validadores de seguridad para contraseñas y otros campos sensibles.
"""
import re
from django.core.exceptions import ValidationError
from django.utils.translation import gettext as _


def validate_password_strength(password):
    """
    Valida que la contraseña cumpla con los requisitos de seguridad:
    - Mínimo 8 caracteres
    - Al menos una letra mayúscula
    - Al menos una letra minúscula
    - Al menos un número
    - Al menos un carácter especial
    """
    if len(password) < 8:
        raise ValidationError(
            _("La contraseña debe tener al menos 8 caracteres."),
            code='password_too_short',
        )
    
    if not re.search(r'[A-Z]', password):
        raise ValidationError(
            _("La contraseña debe contener al menos una letra mayúscula."),
            code='password_no_upper',
        )
    
    if not re.search(r'[a-z]', password):
        raise ValidationError(
            _("La contraseña debe contener al menos una letra minúscula."),
            code='password_no_lower',
        )
    
    if not re.search(r'[0-9]', password):
        raise ValidationError(
            _("La contraseña debe contener al menos un número."),
            code='password_no_digit',
        )
    
    if not re.search(r'[!@#$%^&*(),.?":{}|<>_\-+=\[\]\\/;\'`~]', password):
        raise ValidationError(
            _("La contraseña debe contener al menos un carácter especial (!@#$%^&*(),.?\":{}|<>_-+=[]\\/;'`~)."),
            code='password_no_special',
        )
    
    return True


def validate_password_strength_simple(password):
    """
    Versión simplificada de validación de contraseña (para compatibilidad).
    Requiere:
    - Mínimo 8 caracteres
    - Al menos una letra
    - Al menos un número
    """
    if len(password) < 8:
        raise ValidationError(
            _("La contraseña debe tener al menos 8 caracteres."),
            code='password_too_short',
        )
    
    if not re.search(r'[A-Za-z]', password):
        raise ValidationError(
            _("La contraseña debe contener al menos una letra."),
            code='password_no_letter',
        )
    
    if not re.search(r'[0-9]', password):
        raise ValidationError(
            _("La contraseña debe contener al menos un número."),
            code='password_no_digit',
        )
    
    return True
