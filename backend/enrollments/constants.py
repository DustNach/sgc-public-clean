# author: Javier Ignacio Loncon Barria
"""Constantes centralizadas para el módulo de enrollments."""


class EstadoCurso:
    """Estados permitidos para un curso."""

    PENDIENTE = "Pendiente"
    INGRESADO = "Ingresado"
    AUTORIZADO = "Autorizado"
    FACTURADO = "Facturado"
    LIQUIDADO = "Liquidado"
    RECHAZADO = "Rechazado"

    CHOICES = [
        (PENDIENTE, "Pendiente"),
        (INGRESADO, "Ingresado"),
        (AUTORIZADO, "Autorizado"),
        (FACTURADO, "Facturado"),
        (LIQUIDADO, "Liquidado"),
        (RECHAZADO, "Rechazado"),
    ]

    @classmethod
    def values(cls):
        """Retorna lista de valores permitidos."""
        return [choice[0] for choice in cls.CHOICES]

    @classmethod
    def is_valid(cls, value):
        """Verifica si un valor es válido."""
        return value in cls.values()


class EstadoPago:
    """Estados de pago permitidos."""

    SIN_PAGO = "Sin Pago"
    CE_PAGADA = "CE Pagada"
    OTIC_PAGADA = "OTIC Pagada"
    CE_OTIC_PAGADA = "CE+OTIC Pagada"

    CHOICES = [
        (SIN_PAGO, "Sin Pago"),
        (CE_PAGADA, "CE Pagada"),
        (OTIC_PAGADA, "OTIC Pagada"),
        (CE_OTIC_PAGADA, "CE+OTIC Pagada"),
    ]

    @classmethod
    def values(cls):
        """Retorna lista de valores permitidos."""
        return [choice[0] for choice in cls.CHOICES]

    @classmethod
    def is_valid(cls, value):
        """Verifica si un valor es válido."""
        return value in cls.values()


class Modalidad:
    """Modalidades de curso permitidas."""

    ELEARNING_SINCRONICO = "E-Learning Sincrónico"
    ELEARNING_ASINCRONICO = "E-Learning Asincrónico"
    PRESENCIAL = "Curso Presencial"

    CHOICES = [
        (ELEARNING_SINCRONICO, "E-Learning Sincrónico"),
        (ELEARNING_ASINCRONICO, "E-Learning Asincrónico"),
        (PRESENCIAL, "Curso Presencial"),
    ]

    @classmethod
    def values(cls):
        """Retorna lista de valores permitidos."""
        return [choice[0] for choice in cls.CHOICES]

    @classmethod
    def is_valid(cls, value):
        """Verifica si un valor es válido."""
        return value in cls.values()


class TipoDocumento:
    """Tipos de documento permitidos."""

    DJ = "DJ"
    OC = "OC"
    FACTURA = "FACTURA"
    INFORME_CIERRE = "INFORME_CIERRE"
    OTRO = "OTRO"

    CHOICES = [
        (DJ, "Declaración Jurada"),
        (OC, "Orden de Compra"),
        (FACTURA, "Factura"),
        (INFORME_CIERRE, "Informe de Cierre"),
        (OTRO, "Otro"),
    ]

    @classmethod
    def values(cls):
        """Retorna lista de valores permitidos."""
        return [choice[0] for choice in cls.CHOICES]


# Validaciones numéricas
MIN_HORAS_AUTORIZADAS = 8
MAX_HORAS_AUTORIZADAS = 500
MAX_HORAS_POR_DIA = 12

MIN_PARTICIPANTES = 1
MAX_PARTICIPANTES = 1000

MIN_CODIGO_SENCE = 10000000  # 8 dígitos
MAX_CODIGO_SENCE = 9999999999  # 10 dígitos

MAX_DURACION_DIAS = 730  # 2 años
MIN_DURACION_DIAS = 1

# Validaciones de texto
MAX_RAZON_SOCIAL_LENGTH = 150
MIN_RAZON_SOCIAL_LENGTH = 3

MAX_NOMBRE_CURSO_LENGTH = 200
MIN_NOMBRE_CURSO_LENGTH = 3

MAX_OBSERVACION_LENGTH = 5000

MAX_ORDEN_COMPRA_LENGTH = 50
MIN_ORDEN_COMPRA_LENGTH = 3

MAX_FACTURA_LENGTH = 50
MIN_FACTURA_LENGTH = 3

# Validaciones de archivos
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
ALLOWED_FILE_TYPES = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "image/jpeg",
    "image/png",
]

ALLOWED_FILE_EXTENSIONS = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".jpg", ".jpeg", ".png"]

# Tolerancia para validación de facturación
FACTURACION_TOLERANCIA_PORCENTAJE = 0.15  # 15%
