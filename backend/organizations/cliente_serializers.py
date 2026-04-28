# author: Javier Ignacio Loncon Barria
from rest_framework import serializers

from .models import LegacyCliente


class LegacyClienteSerializer(serializers.ModelSerializer):
    """Serializer para LegacyCliente."""
    
    class Meta:
        model = LegacyCliente
        fields = [
            "cliente_id",
            "nombre_cliente",
        ]
    
    def validate_nombre_cliente(self, value):
        """Validar nombre del cliente."""
        if not value or not value.strip():
            raise serializers.ValidationError("El nombre del cliente es obligatorio")
        
        if len(value.strip()) < 3:
            raise serializers.ValidationError(
                "El nombre del cliente debe tener al menos 3 caracteres"
            )
        
        if len(value) > 100:
            raise serializers.ValidationError(
                "El nombre del cliente es muy largo (máximo 100 caracteres)"
            )
        
        return value.strip()
