# author: Javier Ignacio Loncon Barria
from rest_framework import serializers
from sgc_backend.utils import validate_rut

from .models import LegacyEmpresa, LegacyCliente


class LegacyClienteSerializer(serializers.ModelSerializer):
    class Meta:
        model = LegacyCliente
        fields = ["cliente_id", "nombre_cliente"]
        read_only_fields = ["cliente_id"]
    
    def validate_nombre_cliente(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("El nombre del cliente es obligatorio")
        if len(value.strip()) < 2:
            raise serializers.ValidationError("El nombre debe tener al menos 2 caracteres")
        if len(value) > 100:
            raise serializers.ValidationError("El nombre es muy largo (máximo 100 caracteres)")
        return value.strip()


class LegacyEmpresaSerializer(serializers.ModelSerializer):
    cliente_id = serializers.SerializerMethodField()
    cliente_nombre = serializers.SerializerMethodField()

    class Meta:
        model = LegacyEmpresa
        fields = [
            "rut_empresa",
            "razon_social",
            "cliente_id",
            "cliente_nombre",
            "rut_usuario_representante",
        ]
    
    def get_cliente_id(self, obj: LegacyEmpresa) -> int | None:
        """Obtener el ID del cliente de forma segura."""
        if hasattr(obj, 'cliente') and obj.cliente is not None:
            return obj.cliente.cliente_id
        return None

    def validate_rut_empresa(self, value):
        """Validar RUT de empresa."""
        if not value:
            raise serializers.ValidationError("RUT de empresa es obligatorio")
        validation = validate_rut(value)
        if not validation['valid']:
            raise serializers.ValidationError(validation['message'])
        return validation['formatted']
    
    def validate_razon_social(self, value):
        """Validar razón social."""
        import re
        
        if not value or not value.strip():
            raise serializers.ValidationError("La razón social es obligatoria")
        
        if len(value.strip()) < 3:
            raise serializers.ValidationError(
                "La razón social debe tener al menos 3 caracteres"
            )
        
        if len(value) > 255:
            raise serializers.ValidationError(
                "La razón social es muy larga (máximo 255 caracteres)"
            )
        
        # Validar caracteres permitidos (letras, números, espacios, guiones, puntos, &, comas)
        if not re.match(r'^[a-zA-ZáéíóúÁÉÍÓÚñÑ0-9\s\.\-&,()]+$', value):
            raise serializers.ValidationError(
                "La razón social contiene caracteres no permitidos"
            )
        
        return value.strip()

    def validate_rut_usuario_representante(self, value):
        """Validar RUT del representante."""
        if not value:
            return value
        validation = validate_rut(value)
        if not validation['valid']:
            raise serializers.ValidationError(validation['message'])
        return validation['formatted']

    def get_cliente_nombre(self, obj: LegacyEmpresa) -> str | None:
        """Obtener nombre del cliente de forma segura."""
        if obj.cliente_id is None:
            return None
        try:
            # Usar select_related si está disponible, sino hacer query
            if hasattr(obj, 'cliente') and obj.cliente is not None:
                return obj.cliente.nombre_cliente
            cliente = LegacyCliente.objects.get(cliente_id=obj.cliente_id)
            return cliente.nombre_cliente
        except LegacyCliente.DoesNotExist:
            return None
        except Exception:
            # Si hay cualquier error, retornar None en lugar de fallar
            return None

    def update(self, instance, validated_data):
        # CRÍTICO: Prevenir cambio de RUT empresa (es PK y no debe modificarse)
        if "rut_empresa" in validated_data:
            if validated_data["rut_empresa"] != instance.rut_empresa:
                raise serializers.ValidationError({
                    "rut_empresa": "No se puede modificar el RUT de la empresa. Es un identificador único."
                })
            # Remover rut_empresa de validated_data para evitar intentar actualizarlo
            validated_data.pop("rut_empresa")
        
        # ✅ SENIOR: Permitir actualización de TODOS los demás campos incluyendo rut_usuario_representante
        # No hay restricciones para actualizar el representante - se permite cambio completo
        
        # Actualizar todos los campos permitidos
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        instance.save()
        return instance
