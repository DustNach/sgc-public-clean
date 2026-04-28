"""
Utilidades comunes para el backend SGC.
"""
import re

from .rut_validator import (
    validate_rut,
    is_valid_rut,
    clean_rut,
    format_rut,
    calculate_dv,
)


def sanitize_text(text: str, max_length: int = None) -> str:
    """Sanitiza texto removiendo caracteres peligrosos."""
    if not text:
        return ""
    text = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', text)
    text = re.sub(r'<[^>]+>', '', text)
    text = re.sub(r'<script[^>]*>.*?</script>', '', text, flags=re.IGNORECASE | re.DOTALL)
    if max_length and len(text) > max_length:
        text = text[:max_length]
    return text.strip()


def validate_orden_compra(orden: str) -> tuple:
    """Valida formato de orden de compra."""
    if not orden:
        return True, ""
    orden = orden.strip()
    if len(orden) < 3:
        return False, "Orden de compra muy corta (mínimo 3 caracteres)"
    if len(orden) > 50:
        return False, "Orden de compra muy larga (máximo 50 caracteres)"
    if not re.match(r'^[A-Za-z0-9\s\-]+$', orden):
        return False, "Orden de compra contiene caracteres no permitidos"
    return True, ""


__all__ = [
    'validate_rut',
    'is_valid_rut',
    'clean_rut',
    'format_rut',
    'calculate_dv',
    'sanitize_text',
    'validate_orden_compra',
]
