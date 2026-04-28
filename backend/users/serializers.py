# author: Javier Ignacio Loncon Barria
from rest_framework import serializers
from sgc_backend.utils import validate_rut

from .models import LegacyUsuario, LegacyTipoUsuario
from .validators import validate_password_strength_simple


class LegacyUsuarioSerializer(serializers.ModelSerializer):
    # Campo para escritura (recibe el ID del tipo de usuario)
    id_tipo_usuario = serializers.IntegerField(write_only=True, required=True)
    # Campo para lectura (devuelve el ID del tipo de usuario)
    id_tipo_usuario_read = serializers.SerializerMethodField()

    class Meta:
        model = LegacyUsuario
        fields = [
            "rut_usuario",
            "contrasena",
            "nombres",
            "apellidos",
            "telefono",
            "correo",
            "id_tipo_usuario",
            "id_tipo_usuario_read",
        ]
        extra_kwargs = {
            'contrasena': {'write_only': True}
        }
    
    def get_id_tipo_usuario_read(self, obj):
        """Obtener el ID del tipo de usuario para lectura."""
        if obj.tipo_usuario:
            return obj.tipo_usuario.id_tipo_usuario
        return None
    
    def to_representation(self, instance):
        """Personalizar la representación para lectura."""
        ret = super().to_representation(instance)
        # Renombrar id_tipo_usuario_read a id_tipo_usuario en la salida
        if 'id_tipo_usuario_read' in ret:
            ret['id_tipo_usuario'] = ret.pop('id_tipo_usuario_read')
        return ret

    def validate_rut_usuario(self, value):
        """Validar RUT de usuario."""
        if not value:
            raise serializers.ValidationError("RUT de usuario es obligatorio")
        validation = validate_rut(value)
        if not validation['valid']:
            raise serializers.ValidationError(validation['message'])
        return validation['formatted']
    
    def validate_nombres(self, value):
        """Validar nombres."""
        import re
        
        if not value or not value.strip():
            raise serializers.ValidationError("Los nombres son obligatorios")
        
        if len(value.strip()) < 2:
            raise serializers.ValidationError(
                "Los nombres deben tener al menos 2 caracteres"
            )
        
        if len(value) > 100:
            raise serializers.ValidationError(
                "Los nombres son muy largos (máximo 100 caracteres)"
            )
        
        # Solo letras, espacios y acentos
        if not re.match(r'^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$', value):
            raise serializers.ValidationError(
                "Los nombres solo pueden contener letras"
            )
        
        return value.strip()
    
    def validate_apellidos(self, value):
        """Validar apellidos."""
        import re
        
        if not value or not value.strip():
            raise serializers.ValidationError("Los apellidos son obligatorios")
        
        if len(value.strip()) < 2:
            raise serializers.ValidationError(
                "Los apellidos deben tener al menos 2 caracteres"
            )
        
        if len(value) > 100:
            raise serializers.ValidationError(
                "Los apellidos son muy largos (máximo 100 caracteres)"
            )
        
        # Solo letras, espacios y acentos
        if not re.match(r'^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$', value):
            raise serializers.ValidationError(
                "Los apellidos solo pueden contener letras"
            )
        
        return value.strip()
    
    def validate_correo(self, value):
        """Validar correo electrónico."""
        import re
        
        if not value:
            return value  # Opcional
        
        value = value.strip()
        
        if len(value) > 100:
            raise serializers.ValidationError(
                "El correo es muy largo (máximo 100 caracteres)"
            )
        
        # Validación básica de email
        email_regex = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_regex, value):
            raise serializers.ValidationError("Formato de correo inválido")
        
        return value
    
    def validate_telefono(self, value):
        """Validar teléfono."""
        import re
        
        if not value:
            return value  # Opcional
        
        value = value.strip()
        
        if len(value) > 20:
            raise serializers.ValidationError(
                "El teléfono es muy largo (máximo 20 caracteres)"
            )
        
        # Permitir +, números y espacios
        if not re.match(r'^\+?[0-9\s]{8,15}$', value):
            raise serializers.ValidationError(
                "Formato de teléfono inválido (8-15 dígitos, puede incluir +)"
            )
        
        return value
    
    def validate_contrasena(self, value):
        """Validar fortaleza de contraseña."""
        if not value:
            return value
        
        # Validar fortaleza de contraseña
        try:
            validate_password_strength_simple(value)
        except Exception as e:
            raise serializers.ValidationError(str(e))
        
        return value

    def create(self, validated_data):
        # Extraer id_tipo_usuario del validated_data
        tipo_id = validated_data.pop("id_tipo_usuario", None)
        if tipo_id is None:
            raise serializers.ValidationError({"id_tipo_usuario": "Este campo es requerido."})
        
        try:
            tipo_usuario = LegacyTipoUsuario.objects.get(pk=tipo_id)
        except LegacyTipoUsuario.DoesNotExist:
            raise serializers.ValidationError({
                "id_tipo_usuario": f"Tipo de usuario con ID {tipo_id} no existe."
            })
        
        # Extraer y hashear contraseña
        raw_password = validated_data.pop("contrasena", None)
        usuario = LegacyUsuario(tipo_usuario=tipo_usuario, **validated_data)
        
        if raw_password:
            usuario.set_password(raw_password)
        
        usuario.save()
        return usuario

    def update(self, instance, validated_data):
        # CRÍTICO: Prevenir cambio de RUT (es PK y no debe modificarse)
        if "rut_usuario" in validated_data:
            if validated_data["rut_usuario"] != instance.rut_usuario:
                raise serializers.ValidationError({
                    "rut_usuario": "No se puede modificar el RUT del usuario. Es un identificador único."
                })
            # Remover rut_usuario de validated_data para evitar intentar actualizarlo
            validated_data.pop("rut_usuario")
        
        # Manejar id_tipo_usuario
        tipo_id = validated_data.pop("id_tipo_usuario", None)
        if tipo_id is not None:
            try:
                instance.tipo_usuario = LegacyTipoUsuario.objects.get(pk=tipo_id)
            except LegacyTipoUsuario.DoesNotExist:
                raise serializers.ValidationError({
                    "id_tipo_usuario": f"Tipo de usuario con ID {tipo_id} no existe."
                })

        # Manejar contraseña por separado
        raw_password = validated_data.pop("contrasena", None)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        # Hashear contraseña si se proporciona
        if raw_password:
            instance.set_password(raw_password)

        instance.save()
        return instance
