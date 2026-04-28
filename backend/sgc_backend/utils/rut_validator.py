"""
Validador de RUT chileno para backend.
Implementa el algoritmo de validación del dígito verificador.
"""
import re


def clean_rut(rut: str) -> str:
    """
    Limpia el RUT removiendo puntos, guiones y espacios.
    Ejemplo: '12.345.678-9' -> '123456789'
    """
    if not rut:
        return ""
    return re.sub(r'[.\-\s]', '', str(rut)).upper()


def format_rut(rut: str) -> str:
    """
    Formatea un RUT al formato estándar chileno: XX.XXX.XXX-X
    Ejemplo: '123456789' -> '12.345.678-9'
    """
    cleaned = clean_rut(rut)
    if not cleaned or len(cleaned) < 2:
        return rut
    
    # Separar dígito verificador
    dv = cleaned[-1]
    numbers = cleaned[:-1]
    
    # Formatear con puntos
    formatted_numbers = ""
    for i, digit in enumerate(reversed(numbers)):
        if i > 0 and i % 3 == 0:
            formatted_numbers = "." + formatted_numbers
        formatted_numbers = digit + formatted_numbers
    
    return f"{formatted_numbers}-{dv}"


def calculate_dv(rut_numbers: str) -> str:
    """
    Calcula el dígito verificador de un RUT.
    
    Args:
        rut_numbers: Números del RUT sin dígito verificador
        
    Returns:
        Dígito verificador calculado ('0'-'9' o 'K')
    """
    if not rut_numbers or not rut_numbers.isdigit():
        return ""
    
    reversed_digits = [int(d) for d in reversed(rut_numbers)]
    factors = [2, 3, 4, 5, 6, 7]
    
    total = sum(digit * factors[i % 6] for i, digit in enumerate(reversed_digits))
    remainder = total % 11
    dv = 11 - remainder
    
    if dv == 11:
        return '0'
    elif dv == 10:
        return 'K'
    else:
        return str(dv)


def validate_rut(rut: str) -> dict:
    """
    Valida un RUT chileno completo.
    
    Args:
        rut: RUT a validar (puede estar con o sin formato)
        
    Returns:
        dict con 'valid' (bool) y 'message' (str)
    """
    if not rut:
        return {
            'valid': False,
            'message': 'RUT no puede estar vacío'
        }
    
    cleaned = clean_rut(rut)
    
    # Validar longitud mínima
    if len(cleaned) < 2:
        return {
            'valid': False,
            'message': 'RUT demasiado corto'
        }
    
    # Validar longitud máxima (8 dígitos + 1 DV = 9 caracteres)
    if len(cleaned) > 9:
        return {
            'valid': False,
            'message': 'RUT demasiado largo'
        }
    
    # Separar números y dígito verificador
    dv_provided = cleaned[-1]
    rut_numbers = cleaned[:-1]
    
    # Validar que los números sean dígitos
    if not rut_numbers.isdigit():
        return {
            'valid': False,
            'message': 'RUT contiene caracteres inválidos'
        }
    
    # Validar que el DV sea válido (0-9 o K)
    if not (dv_provided.isdigit() or dv_provided == 'K'):
        return {
            'valid': False,
            'message': 'Dígito verificador inválido'
        }
    
    # Calcular y comparar dígito verificador
    dv_calculated = calculate_dv(rut_numbers)
    
    if dv_provided != dv_calculated:
        return {
            'valid': False,
            'message': f'Dígito verificador incorrecto. Debería ser {dv_calculated}'
        }
    
    return {
        'valid': True,
        'message': 'RUT válido',
        'formatted': format_rut(rut),
        'cleaned': cleaned
    }


def is_valid_rut(rut: str) -> bool:
    """
    Versión simplificada que solo retorna True/False.
    
    Args:
        rut: RUT a validar
        
    Returns:
        True si el RUT es válido, False en caso contrario
    """
    return validate_rut(rut)['valid']
