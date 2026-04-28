# author: Javier Ignacio Loncon Barria
"""Utilidades compartidas del proyecto."""
import re


def validate_rut(rut: str) -> dict:
    """Valida un RUT chileno.
    
    Args:
        rut: RUT en formato XX.XXX.XXX-X o XXXXXXXX-X
        
    Returns:
        Dict con keys: 'valid' (bool), 'message' (str), 'formatted' (str)
    """
    if not rut:
        return {'valid': False, 'message': 'RUT es obligatorio', 'formatted': ''}
    
    original_rut = rut
    
    # Limpiar formato
    rut_clean = rut.replace(".", "").replace("-", "").upper().strip()
    
    if len(rut_clean) < 2:
        return {'valid': False, 'message': 'RUT demasiado corto', 'formatted': original_rut}
    
    # Separar número y dígito verificador
    rut_num = rut_clean[:-1]
    dv = rut_clean[-1]
    
    # Validar que el número sea numérico
    if not rut_num.isdigit():
        return {'valid': False, 'message': 'RUT contiene caracteres inválidos', 'formatted': original_rut}
    
    # Calcular dígito verificador
    suma = 0
    multiplo = 2
    
    for digit in reversed(rut_num):
        suma += int(digit) * multiplo
        multiplo += 1
        if multiplo > 7:
            multiplo = 2
    
    resto = suma % 11
    dv_calculado = 11 - resto
    
    if dv_calculado == 11:
        dv_esperado = "0"
    elif dv_calculado == 10:
        dv_esperado = "K"
    else:
        dv_esperado = str(dv_calculado)
    
    if dv != dv_esperado:
        return {
            'valid': False,
            'message': f'Dígito verificador incorrecto. Debería ser {dv_esperado}',
            'formatted': original_rut
        }
    
    # Formatear RUT: XX.XXX.XXX-X
    num = int(rut_num)
    num_formateado = f"{num:,}".replace(",", ".")
    formatted = f"{num_formateado}-{dv}"
    
    return {'valid': True, 'message': '', 'formatted': formatted}


def sanitize_text(text: str, max_length: int = None) -> str:
    """Sanitiza texto removiendo caracteres peligrosos.
    
    Args:
        text: Texto a sanitizar
        max_length: Longitud máxima opcional
        
    Returns:
        Texto sanitizado
    """
    if not text:
        return ""
    
    # Remover caracteres de control y NULL bytes
    text = re.sub(r'[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]', '', text)
    
    # Remover tags HTML básicos
    text = re.sub(r'<[^>]+>', '', text)
    
    # Remover scripts
    text = re.sub(r'<script[^>]*>.*?</script>', '', text, flags=re.IGNORECASE | re.DOTALL)
    
    # Limitar longitud si se especifica
    if max_length and len(text) > max_length:
        text = text[:max_length]
    
    return text.strip()


def validate_orden_compra(orden: str) -> tuple[bool, str]:
    """Valida formato de orden de compra.
    
    Args:
        orden: Número de orden de compra
        
    Returns:
        Tupla (es_valido, mensaje_error)
    """
    if not orden:
        return True, ""  # Opcional
    
    orden = orden.strip()
    
    if len(orden) < 3:
        return False, "Orden de compra muy corta (mínimo 3 caracteres)"
    
    if len(orden) > 50:
        return False, "Orden de compra muy larga (máximo 50 caracteres)"
    
    # Solo alfanuméricos, espacios y guiones
    if not re.match(r'^[A-Za-z0-9\s\-]+$', orden):
        return False, "Orden de compra contiene caracteres no permitidos"
    
    return True, ""
