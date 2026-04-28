# author: Javier Ignacio Loncon Barria
from django.db import models


class LegacyRegistro(models.Model):
    id_registro = models.BigAutoField(db_column="id_registro", primary_key=True)
    razon_social = models.CharField(db_column="razon_social", max_length=150, blank=True, null=True)
    rut_empresa = models.CharField(db_column="rut_empresa", max_length=12, blank=True, null=True)
    nombre_curso = models.CharField(db_column="nombre_curso", max_length=200, blank=True, null=True)
    modalidad = models.CharField(db_column="modalidad", max_length=100)
    codigo_sence = models.BigIntegerField(db_column="codigo_sence", blank=True, null=True)
    codigo_curso = models.IntegerField(db_column="codigo_curso", blank=True, null=True)
    fecha_propuesta = models.DateField(db_column="fecha_propuesta", blank=True, null=True)
    fecha_inicio = models.DateField(db_column="fecha_inicio", blank=True, null=True)
    fecha_fin = models.DateField(db_column="fecha_fin", blank=True, null=True)
    num_participantes = models.IntegerField(db_column="num_participantes", blank=True, null=True)
    num_participantes_asist = models.IntegerField(db_column="num_participantes_asist", blank=True, null=True)
    part_notas_pend = models.IntegerField(db_column="part_notas_pend", blank=True, null=True)
    djp = models.CharField(db_column="djp", max_length=50)
    faltantes_djp = models.IntegerField(db_column="faltantes_djp", blank=True, null=True)
    valor_participante = models.IntegerField(db_column="valor_participante", blank=True, null=True)
    orden_compra = models.CharField(db_column="orden_compra", max_length=50, blank=True, null=True)
    numero_factura = models.CharField(db_column="numero_factura", max_length=50, blank=True, null=True)
    facturacion_otic = models.IntegerField(db_column="facturacion_otic", blank=True, null=True)
    facturacion_costo_empresa = models.IntegerField(db_column="facturacion_costo_empresa", blank=True, null=True)
    total_facturado = models.IntegerField(db_column="total_facturado")
    estado_curso = models.CharField(db_column="estado_curso", max_length=50)
    estado_pago = models.CharField(db_column="estado_pago", max_length=50)
    observacion = models.TextField(db_column="observacion", blank=True, null=True)
    es_individual = models.BooleanField(db_column="es_individual", default=False)
    tipo_documento_bf = models.CharField(db_column="tipo_documento_bf", max_length=50)
    diplomas = models.BooleanField(db_column="diplomas", default=False)
    credenial = models.BooleanField(db_column="credenial", default=False)
    glosa = models.TextField(db_column="glosa", blank=True, null=True)

    class Meta:
        managed = False
        db_table = "registro"
        ordering = ['id_registro']


class LegacyInscripcion(models.Model):
    """Modelo legacy para la tabla `inscripcion`.

    Permite múltiples inscripciones del mismo participante:
    - Mismo curso con diferentes empresas
    - Diferentes cursos con la misma empresa
    - Múltiples versiones del mismo curso
    
    NOTA: Esta tabla no tiene primary key real pero Django necesita uno.
    Usamos rut_usuario como PK solo para que Django no agregue 'id' automático.
    """

    rut_usuario = models.CharField(db_column="rut_usuario", max_length=12, primary_key=True)
    codigo_curso = models.IntegerField(db_column="codigo_curso")
    rut_empresa = models.CharField(db_column="rut_empresa", max_length=12)
    diplomas = models.CharField(db_column="diplomas", max_length=900, blank=True, null=True)
    credencial = models.CharField(db_column="credencial", max_length=900, blank=True, null=True)

    class Meta:
        managed = False
        db_table = "inscripcion"
        # Django necesita PK pero la tabla no la tiene - usamos rut_usuario como workaround
        ordering = ['rut_usuario', 'codigo_curso', 'rut_empresa']


class RegistroDocumento(models.Model):
    TIPO_DJ = "DJ"
    TIPO_OC = "OC"
    TIPO_FACTURA = "FACTURA"
    TIPO_INFORME_CIERRE = "INFORME_CIERRE"
    TIPO_OTRO = "OTRO"

    TIPO_CHOICES = [
        (TIPO_DJ, "Declaración Jurada"),
        (TIPO_OC, "Orden de Compra"),
        (TIPO_FACTURA, "Factura"),
        (TIPO_INFORME_CIERRE, "Informe de Cierre"),
        (TIPO_OTRO, "Otro"),
    ]

    id = models.BigAutoField(primary_key=True)
    id_registro = models.BigIntegerField(db_index=True)
    tipo_documento = models.CharField(max_length=50, choices=TIPO_CHOICES)
    file_path = models.CharField(max_length=900)
    original_name = models.CharField(max_length=255, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "registro_documento"
