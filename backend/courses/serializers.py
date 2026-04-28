# author: Javier Ignacio Loncon Barria
from rest_framework import serializers
from .models import LegacyCurso, LegacyCategoria, LegacyVersionCurso


class LegacyCategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = LegacyCategoria
        fields = ['categoria_id', 'nombre_categoria']


class LegacyCursoSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.CharField(source='categoria.nombre_categoria', read_only=True)
    categoria_id = serializers.IntegerField(source='categoria.categoria_id', read_only=True)

    class Meta:
        model = LegacyCurso
        fields = ['codigo_sence', 'nombre_curso', 'modalidad', 'categoria_id', 'categoria_nombre', 'propuesta_curso']


class LegacyVersionCursoSerializer(serializers.ModelSerializer):
    """Serializer basado en modelo para versiones de curso"""
    codigo_sence = serializers.IntegerField(source='curso.codigo_sence', read_only=True)
    nombre_curso = serializers.CharField(source='curso.nombre_curso', read_only=True)
    modalidad = serializers.CharField(source='curso.modalidad', read_only=True)
    categoria_nombre = serializers.SerializerMethodField()
    propuesta_curso = serializers.SerializerMethodField()
    informe_cierre = serializers.SerializerMethodField()
    
    class Meta:
        model = LegacyVersionCurso
        fields = ['codigo_curso', 'codigo_sence', 'nombre_curso', 'modalidad', 'fecha_inicio', 'fecha_fin', 'categoria_nombre', 'propuesta_curso', 'informe_cierre']
    
    def get_categoria_nombre(self, obj):
        """Obtener nombre de categoría de forma segura"""
        try:
            if obj.curso and obj.curso.categoria:
                return obj.curso.categoria.nombre_categoria
            return "Sin categoría"
        except Exception:
            return "Sin categoría"
    
    def get_propuesta_curso(self, obj):
        """Construir URL completa para propuesta de curso"""
        try:
            if obj.curso and obj.curso.propuesta_curso:
                # Si ya tiene /media/ al inicio, devolverla tal cual
                if obj.curso.propuesta_curso.startswith('/media/'):
                    return obj.curso.propuesta_curso
                # Si no, agregar /media/ al inicio
                return f"/media/{obj.curso.propuesta_curso}"
            return None
        except Exception:
            return None
    
    def get_informe_cierre(self, obj):
        """Construir URL completa para informe de cierre"""
        try:
            if obj.informe_cierre:
                # Si ya tiene /media/ al inicio, devolverla tal cual
                if obj.informe_cierre.startswith('/media/'):
                    return obj.informe_cierre
                # Si no, agregar /media/ al inicio
                return f"/media/{obj.informe_cierre}"
            return None
        except Exception:
            return None


class CursoVersionSerializer(serializers.Serializer):
    codigo_curso = serializers.IntegerField()
    codigo_sence = serializers.IntegerField()
    nombre_curso = serializers.CharField()
    modalidad = serializers.CharField()
    fecha_inicio = serializers.DateField(allow_null=True, required=False)
    fecha_fin = serializers.DateField(allow_null=True, required=False)
    categoria_nombre = serializers.CharField()
    propuesta_curso = serializers.CharField(allow_null=True, allow_blank=True)
    informe_cierre = serializers.CharField(allow_null=True, allow_blank=True)


class CursoDataSerializer(serializers.Serializer):
    codigo_sence = serializers.IntegerField(required=False, allow_null=True)
    nombre_curso = serializers.CharField()
    modalidad = serializers.CharField()
    categoria_id = serializers.IntegerField()


class VersionCursoDataSerializer(serializers.Serializer):
    codigo_curso = serializers.IntegerField(required=False, allow_null=True)
    codigo_sence = serializers.IntegerField(required=False, allow_null=True)
    fecha_inicio = serializers.DateField(required=False, allow_null=True)
    fecha_fin = serializers.DateField()

    def validate(self, data):
        """Validar fechas de forma cruzada."""
        from datetime import date, timedelta
        
        fecha_inicio = data.get('fecha_inicio')
        fecha_fin = data.get('fecha_fin')

        # Si no se proporciona fecha_inicio, usar fecha de hoy
        if not fecha_inicio:
            fecha_inicio = date.today()
            data['fecha_inicio'] = fecha_inicio

        # Fecha fin es obligatoria
        if not fecha_fin:
            raise serializers.ValidationError({
                "fecha_fin": "La fecha de término es obligatoria"
            })

        # Fecha fin debe ser posterior a fecha inicio
        if fecha_fin <= fecha_inicio:
            raise serializers.ValidationError({
                "fecha_fin": "La fecha de término debe ser posterior a la fecha de inicio"
            })

        # Duración mínima: 1 día
        duracion = (fecha_fin - fecha_inicio).days
        if duracion < 1:
            raise serializers.ValidationError({
                "fecha_fin": "El curso debe durar al menos 1 día"
            })

        # Duración máxima: 5 años (más flexible)
        if duracion > 1825:
            raise serializers.ValidationError({
                "fecha_fin": "El curso no puede durar más de 5 años"
            })

        # Fecha fin no muy lejana (10 años en el futuro - más flexible)
        dentro_10_anios = date.today() + timedelta(days=3650)
        if fecha_fin > dentro_10_anios:
            raise serializers.ValidationError({
                "fecha_fin": "La fecha de término no puede ser más de 10 años en el futuro"
            })

        return data


class RegistrarCursoSerializer(serializers.Serializer):
    courseType = serializers.ChoiceField(choices=["sence", "no_sence_empresa", "individual"])
    isNewCourse = serializers.BooleanField()
    versionCursoData = VersionCursoDataSerializer()
    cursoData = CursoDataSerializer(required=False, allow_null=True)
