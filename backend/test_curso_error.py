import os
import django
import sys

# Configurar Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
sys.path.insert(0, '/app')
django.setup()

from courses.models import LegacyCurso, LegacyVersionCurso, LegacyCategoria
from courses.serializers import RegistrarCursoSerializer
from django.db.models import Max

# Datos de prueba del frontend
test_data = {
    "courseType": "sence",
    "isNewCourse": True,
    "versionCursoData": {
        "codigo_curso": 6759005,
        "fecha_inicio": "2026-01-19",
        "fecha_fin": "2026-01-27"
    },
    "cursoData": {
        "codigo_sence": 1238063325,
        "nombre_curso": "CURSO OMI 4.02 Operador Primera Respuesta (Oprc Nivel 1)",
        "modalidad": "E-Learning Sincrónico",
        "categoria_id": 6
    }
}

print("=" * 80)
print("TESTING CURSO REGISTRATION")
print("=" * 80)

try:
    # Validar con el serializer
    serializer = RegistrarCursoSerializer(data=test_data)
    if not serializer.is_valid():
        print(f"❌ Validation errors: {serializer.errors}")
        sys.exit(1)
    
    print("✅ Serializer validation passed")
    data = serializer.validated_data
    print(f"Validated data: {data}")
    
    course_type = data["courseType"]
    is_new_course = data["isNewCourse"]
    version_data = data["versionCursoData"]
    curso_data = data.get("cursoData")
    
    print(f"\ncourse_type: {course_type}")
    print(f"is_new_course: {is_new_course}")
    print(f"version_data: {version_data}")
    print(f"curso_data: {curso_data}")
    
    # Verificar categoría
    categoria_id = curso_data["categoria_id"]
    print(f"\nBuscando categoría con ID: {categoria_id}")
    
    try:
        categoria = LegacyCategoria.objects.get(pk=categoria_id)
        print(f"✅ Categoría encontrada: {categoria.nombre_categoria}")
    except LegacyCategoria.DoesNotExist:
        print(f"❌ Categoría no existe")
        sys.exit(1)
    
    # Generar codigo_sence
    codigo_sence = curso_data.get("codigo_sence")
    print(f"\ncodigo_sence del request: {codigo_sence}")
    
    if codigo_sence is None:
        max_codigo = LegacyCurso.objects.aggregate(max_cs=Max("codigo_sence"))["max_cs"] or 0
        codigo_sence = max_codigo + 1
        print(f"codigo_sence generado: {codigo_sence}")
    
    # Generar codigo_curso
    codigo_curso = version_data.get("codigo_curso")
    print(f"\ncodigo_curso del request: {codigo_curso}")
    
    if codigo_curso is None:
        max_existing = LegacyVersionCurso.objects.aggregate(max_cc=Max("codigo_curso"))["max_cc"] or 0
        codigo_curso = max_existing + 1
        print(f"codigo_curso generado: {codigo_curso}")
    
    print("\n" + "=" * 80)
    print("✅ TEST PASSED - No errors detected")
    print("=" * 80)
    
except Exception as e:
    print("\n" + "=" * 80)
    print(f"❌ ERROR: {str(e)}")
    print("=" * 80)
    import traceback
    traceback.print_exc()
    sys.exit(1)
