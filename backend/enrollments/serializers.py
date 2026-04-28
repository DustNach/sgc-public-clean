# author: Javier Ignacio Loncon Barria
from rest_framework import serializers
from datetime import timedelta

from organizations.models import LegacyEmpresa, LegacyCliente
from users.models import LegacyUsuario
from courses.models import LegacyVersionCurso
from sgc_backend.utils import validate_rut, sanitize_text, validate_orden_compra

from .models import LegacyRegistro, LegacyInscripcion, RegistroDocumento
from .constants import (
    EstadoCurso,
    EstadoPago,
    Modalidad,
    MIN_HORAS_AUTORIZADAS,
    MAX_HORAS_AUTORIZADAS,
    MAX_HORAS_POR_DIA,
    MIN_PARTICIPANTES,
    MAX_PARTICIPANTES,
    MIN_CODIGO_SENCE,
    MAX_CODIGO_SENCE,
    MAX_DURACION_DIAS,
    MIN_DURACION_DIAS,
    MAX_RAZON_SOCIAL_LENGTH,
    MIN_RAZON_SOCIAL_LENGTH,
    MAX_NOMBRE_CURSO_LENGTH,
    MIN_NOMBRE_CURSO_LENGTH,
    MAX_OBSERVACION_LENGTH,
    MAX_ORDEN_COMPRA_LENGTH,
    MAX_FACTURA_LENGTH,
    FACTURACION_TOLERANCIA_PORCENTAJE,
)


class LegacyRegistroSerializer(serializers.ModelSerializer):
    horas_autorizadas = serializers.IntegerField(
        required=False,
        allow_null=True,
        write_only=True,
    )

    # Usar constantes centralizadas
    ALLOWED_ESTADOS_CURSO = EstadoCurso.values()

    class Meta:
        model = LegacyRegistro
        fields = [
            "id_registro",
            "razon_social",
            "rut_empresa",
            "nombre_curso",
            "modalidad",
            "codigo_sence",
            "codigo_curso",
            "fecha_propuesta",
            "fecha_inicio",
            "fecha_fin",
            "num_participantes",
            "num_participantes_asist",
            "part_notas_pend",
            "djp",
            "faltantes_djp",
            "valor_participante",
            "orden_compra",
            "numero_factura",
            "facturacion_otic",
            "facturacion_costo_empresa",
            "total_facturado",
            "estado_curso",
            "estado_pago",
            "observacion",
            "es_individual",
            "tipo_documento_bf",
            "diplomas",
            "credenial",
            "glosa",
            "horas_autorizadas",
        ]
        read_only_fields = ["id_registro", "total_facturado"]

    def validate_estado_curso(self, value: str) -> str:
        """Valida estado de curso usando constantes centralizadas."""
        if not EstadoCurso.is_valid(value):
            raise serializers.ValidationError(
                f"Estado de curso no válido. Debe ser uno de: {', '.join(EstadoCurso.values())}"
            )
        return value
    
    def validate_estado_pago(self, value: str) -> str:
        """Valida estado de pago usando constantes centralizadas."""
        if not EstadoPago.is_valid(value):
            raise serializers.ValidationError(
                f"Estado de pago no válido. Debe ser uno de: {', '.join(EstadoPago.values())}"
            )
        return value
    
    def validate_modalidad(self, value: str) -> str:
        """Valida modalidad del curso."""
        if not Modalidad.is_valid(value):
            raise serializers.ValidationError(
                f"Modalidad no válida. Debe ser una de: {', '.join(Modalidad.values())}"
            )
        return value
    
    def validate_rut_empresa(self, value: str) -> str:
        """Valida RUT de empresa."""
        if value and not validate_rut(value):
            raise serializers.ValidationError("RUT de empresa inválido")
        return value
    
    def validate_razon_social(self, value: str) -> str:
        """Valida razón social."""
        if value:
            value = value.strip()
            if len(value) < MIN_RAZON_SOCIAL_LENGTH:
                raise serializers.ValidationError(
                    f"Razón social muy corta (mínimo {MIN_RAZON_SOCIAL_LENGTH} caracteres)"
                )
            if len(value) > MAX_RAZON_SOCIAL_LENGTH:
                raise serializers.ValidationError(
                    f"Razón social muy larga (máximo {MAX_RAZON_SOCIAL_LENGTH} caracteres)"
                )
        return value
    
    def validate_nombre_curso(self, value: str) -> str:
        """Valida nombre del curso."""
        if value:
            value = value.strip()
            if len(value) < MIN_NOMBRE_CURSO_LENGTH:
                raise serializers.ValidationError(
                    f"Nombre de curso muy corto (mínimo {MIN_NOMBRE_CURSO_LENGTH} caracteres)"
                )
            if len(value) > MAX_NOMBRE_CURSO_LENGTH:
                raise serializers.ValidationError(
                    f"Nombre de curso muy largo (máximo {MAX_NOMBRE_CURSO_LENGTH} caracteres)"
                )
        return value
    
    def validate_codigo_sence(self, value: int) -> int:
        """Valida código SENCE."""
        if value is not None:
            if value < MIN_CODIGO_SENCE or value > MAX_CODIGO_SENCE:
                raise serializers.ValidationError(
                    f"Código SENCE inválido (debe tener entre 8 y 10 dígitos)"
                )
        return value
    
    def validate_num_participantes(self, value: int) -> int:
        """Valida número de participantes."""
        if value is not None:
            if value < MIN_PARTICIPANTES:
                raise serializers.ValidationError(
                    f"Número de participantes debe ser al menos {MIN_PARTICIPANTES}"
                )
            if value > MAX_PARTICIPANTES:
                raise serializers.ValidationError(
                    f"Número de participantes no puede exceder {MAX_PARTICIPANTES}"
                )
        return value
    
    def validate_num_participantes_asist(self, value: int) -> int:
        """Valida número de asistentes."""
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Número de asistentes no puede ser negativo"
            )
        return value
    
    def validate_part_notas_pend(self, value: int) -> int:
        """Valida participantes con notas pendientes."""
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Participantes con notas pendientes no puede ser negativo"
            )
        return value
    
    def validate_faltantes_djp(self, value: int) -> int:
        """Valida faltantes de DJP."""
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Faltantes DJP no puede ser negativo"
            )
        return value
    
    def validate_valor_participante(self, value: int) -> int:
        """Valida valor por participante."""
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Valor por participante no puede ser negativo"
            )
        return value
    
    def validate_facturacion_otic(self, value: int) -> int:
        """Valida facturación OTIC."""
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Facturación OTIC no puede ser negativa"
            )
        return value
    
    def validate_facturacion_costo_empresa(self, value: int) -> int:
        """Valida facturación costo empresa."""
        if value is not None and value < 0:
            raise serializers.ValidationError(
                "Facturación costo empresa no puede ser negativa"
            )
        return value
    
    def validate_orden_compra(self, value: str) -> str:
        """Valida orden de compra."""
        if value:
            is_valid, error_msg = validate_orden_compra(value)
            if not is_valid:
                raise serializers.ValidationError(error_msg)
        return value
    
    def validate_numero_factura(self, value: str) -> str:
        """Valida número de factura."""
        if value:
            value = value.strip()
            if len(value) < 3:
                raise serializers.ValidationError(
                    "Número de factura muy corto (mínimo 3 caracteres)"
                )
            if len(value) > MAX_FACTURA_LENGTH:
                raise serializers.ValidationError(
                    f"Número de factura muy largo (máximo {MAX_FACTURA_LENGTH} caracteres)"
                )
        return value
    
    def validate_observacion(self, value: str) -> str:
        """Valida y sanitiza observación."""
        if value:
            # Sanitizar HTML/scripts
            value = sanitize_text(value, MAX_OBSERVACION_LENGTH)
            if len(value) > MAX_OBSERVACION_LENGTH:
                raise serializers.ValidationError(
                    f"Observación muy larga (máximo {MAX_OBSERVACION_LENGTH} caracteres)"
                )
        return value
    
    def validate(self, data):
        """Validaciones cruzadas entre campos."""
        errors = {}
        
        # Validación de fechas
        fecha_inicio = data.get('fecha_inicio')
        fecha_fin = data.get('fecha_fin')
        horas_autorizadas = data.get('horas_autorizadas')
        
        if fecha_inicio and fecha_fin:
            # Validar orden
            if fecha_fin <= fecha_inicio:
                errors['fecha_fin'] = 'Fecha de fin debe ser posterior a fecha de inicio'
            else:
                # Calcular duración
                duracion = fecha_fin - fecha_inicio
                duracion_dias = duracion.days
                
                # Validar duración mínima
                if duracion_dias < MIN_DURACION_DIAS:
                    errors['fecha_fin'] = f'Duración mínima del curso: {MIN_DURACION_DIAS} día'
                
                # Validar duración máxima
                if duracion_dias > MAX_DURACION_DIAS:
                    errors['fecha_fin'] = f'Duración máxima del curso: {MAX_DURACION_DIAS} días (2 años)'
                
                # Validar coherencia con horas autorizadas
                if horas_autorizadas and duracion_dias > 0:
                    horas_por_dia = horas_autorizadas / duracion_dias
                    if horas_por_dia > MAX_HORAS_POR_DIA:
                        errors['horas_autorizadas'] = (
                            f'Horas autorizadas exceden {MAX_HORAS_POR_DIA} horas/día '
                            f'(no realista para la duración del curso)'
                        )
        
        # Validar horas autorizadas
        if horas_autorizadas is not None:
            if horas_autorizadas < MIN_HORAS_AUTORIZADAS:
                errors['horas_autorizadas'] = f'Mínimo {MIN_HORAS_AUTORIZADAS} horas'
            if horas_autorizadas > MAX_HORAS_AUTORIZADAS:
                errors['horas_autorizadas'] = f'Máximo {MAX_HORAS_AUTORIZADAS} horas'
        
        # Validar participantes vs asistentes
        num_part = data.get('num_participantes')
        num_asist = data.get('num_participantes_asist')
        
        if num_part and num_asist:
            if num_asist > num_part:
                errors['num_participantes_asist'] = (
                    'Asistentes no pueden superar el total de participantes'
                )
        
        # Validar participantes vs notas pendientes
        part_notas_pend = data.get('part_notas_pend')
        if num_part and part_notas_pend:
            if part_notas_pend > num_part:
                errors['part_notas_pend'] = (
                    'Participantes con notas pendientes no pueden superar el total'
                )
        
        # Validar participantes vs faltantes DJP
        faltantes_djp = data.get('faltantes_djp')
        djp = data.get('djp')
        
        if num_part and faltantes_djp:
            if faltantes_djp > num_part:
                errors['faltantes_djp'] = (
                    'Faltantes DJP no pueden superar el total de participantes'
                )
        
        # Validar coherencia DJP
        if djp == "Emitidos" and faltantes_djp and faltantes_djp > 0:
            errors['faltantes_djp'] = (
                'Si DJP está "Emitidos", no debería haber faltantes'
            )
        
        # Validar coherencia de facturación
        valor_part = data.get('valor_participante')
        fact_otic = data.get('facturacion_otic') or 0
        fact_empresa = data.get('facturacion_costo_empresa') or 0
        
        if valor_part and num_part and (fact_otic > 0 or fact_empresa > 0):
            total_esperado = valor_part * num_part
            total_facturado = fact_otic + fact_empresa
            
            if total_esperado > 0 and total_facturado > 0:
                diferencia = abs(total_facturado - total_esperado)
                tolerancia = total_esperado * FACTURACION_TOLERANCIA_PORCENTAJE
                
                if diferencia > tolerancia:
                    errors['facturacion_costo_empresa'] = (
                        f'Total facturado ({total_facturado}) difiere significativamente '
                        f'del valor esperado ({total_esperado}). '
                        f'Diferencia: {diferencia}, Tolerancia: {int(tolerancia)}'
                    )
        
        if errors:
            raise serializers.ValidationError(errors)
        
        return data

    def _pop_extras(self, validated_data):
        validated_data.pop("horas_autorizadas", None)
        return validated_data

    def _set_total_facturado(self, validated_data):
        otic = validated_data.get("facturacion_otic") or 0
        ce = validated_data.get("facturacion_costo_empresa") or 0
        validated_data["total_facturado"] = otic + ce

    def _calculate_estado_pago(self, otic, ce):
        otic = otic or 0
        ce = ce or 0

        if otic > 0 and ce > 0:
            return "CE+OTIC Pagada"
        if ce > 0:
            return "CE Pagada"
        if otic > 0:
            return "OTIC Pagada"
        return "Sin Pago"

    def _set_estado_pago(self, validated_data):
        otic = validated_data.get("facturacion_otic")
        ce = validated_data.get("facturacion_costo_empresa")
        validated_data["estado_pago"] = self._calculate_estado_pago(otic, ce)

    def create(self, validated_data):
        validated_data = self._pop_extras(validated_data)
        self._set_total_facturado(validated_data)
        self._set_estado_pago(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data = self._pop_extras(validated_data)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Recalcular total_facturado y estado_pago a partir de los valores actuales
        otic = instance.facturacion_otic or 0
        ce = instance.facturacion_costo_empresa or 0
        instance.total_facturado = otic + ce
        instance.estado_pago = self._calculate_estado_pago(otic, ce)
        instance.save()
        return instance


class LegacyInscripcionSerializer(serializers.ModelSerializer):
    class Meta:
        model = LegacyInscripcion
        fields = [
            "rut_usuario",
            "codigo_curso",
            "rut_empresa",
            "diplomas",
            "credencial",
        ]

    def create(self, validated_data):
        """Crea una inscripción validando referencias básicas.

        - Verifica que existan el usuario, la empresa y la versión de curso.
        - Permite múltiples inscripciones del mismo participante (mismo curso con diferentes empresas, etc.).
        """

        rut_usuario = validated_data.get("rut_usuario")
        rut_empresa = validated_data.get("rut_empresa")
        codigo_curso = validated_data.get("codigo_curso")

        errors = {}

        if rut_usuario and not LegacyUsuario.objects.filter(rut_usuario=rut_usuario).exists():
            errors["rut_usuario"] = "No existe un usuario registrado con este RUT."

        if rut_empresa and not LegacyEmpresa.objects.filter(rut_empresa=rut_empresa).exists():
            errors["rut_empresa"] = "No existe una empresa registrada con este RUT."

        if codigo_curso is not None and not LegacyVersionCurso.objects.filter(
            codigo_curso=codigo_curso
        ).exists():
            errors["codigo_curso"] = "No existe una versión de curso con este código."

        # Removida la validación de inscripciones duplicadas para permitir múltiples inscripciones

        if errors:
            raise serializers.ValidationError(errors)

        return super().create(validated_data)


class InscripcionParticipanteSerializer(serializers.Serializer):
    """DTO de lectura para listar inscripciones con datos enriquecidos.

    Este serializer no está ligado a un modelo concreto; se utiliza para
    exponer, desde el dominio de enrollments, una vista agregada que combina
    usuario, curso (versión) y empresa.
    """

    rut_usuario = serializers.CharField()
    nombres = serializers.CharField(allow_blank=True)
    apellidos = serializers.CharField(allow_blank=True)
    correo = serializers.CharField(allow_blank=True)
    telefono = serializers.CharField(allow_blank=True)

    codigo_curso = serializers.IntegerField()
    nombre_curso = serializers.CharField(allow_blank=True)
    codigo_sence = serializers.IntegerField(allow_null=True)
    fecha_inicio = serializers.DateField(allow_null=True)
    fecha_fin = serializers.DateField(allow_null=True)

    rut_empresa = serializers.CharField()
    razon_social = serializers.CharField(allow_blank=True)

    cliente_id = serializers.IntegerField(allow_null=True)
    cliente_nombre = serializers.CharField(allow_null=True, allow_blank=True)

    diplomas = serializers.CharField(allow_null=True, allow_blank=True)
    credencial = serializers.CharField(allow_null=True, allow_blank=True)
    propuesta_curso = serializers.CharField(allow_null=True, allow_blank=True)
    informe_cierre = serializers.CharField(allow_null=True, allow_blank=True)


class RegistroDocumentoSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = RegistroDocumento
        fields = [
            "id",
            "id_registro",
            "tipo_documento",
            "file_path",
            "original_name",
            "uploaded_at",
            "file_url",
        ]
        read_only_fields = ["id", "file_path", "original_name", "uploaded_at", "file_url"]

    def get_file_url(self, obj):
        """Genera la URL para descargar/visualizar el documento."""
        request = self.context.get('request')
        if request and obj.file_path:
            return request.build_absolute_uri(
                f"/api/v1/registros/{obj.id_registro}/documentos/{obj.id}/download/"
            )
        return None
