# author: Javier Ignacio Loncon Barria
from rest_framework import serializers

class RutLoginSerializer(serializers.Serializer):
    rut_usuario = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate_rut_usuario(self, value):
        """Validar que el RUT no esté vacío."""
        if not value or not value.strip():
            raise serializers.ValidationError("El RUT es obligatorio")
        return value.strip()

    def validate_password(self, value):
        """Validar que la contraseña no esté vacía."""
        if not value or not value.strip():
            raise serializers.ValidationError("La contraseña es obligatoria")
        return value
