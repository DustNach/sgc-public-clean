#!/usr/bin/env python3
"""
Script de Verificación de Integridad de Archivos - Nivel Senior
Verifica que todas las referencias en BD tengan su archivo físico correspondiente
"""

import os
import sys
import django

# Configurar Django
sys.path.insert(0, '/app')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'sgc_backend.settings')
django.setup()

from courses.models import LegacyCurso, LegacyVersionCurso
from enrollments.models import LegacyInscripcion
from django.conf import settings

def verificar_archivos():
    """Verifica integridad de archivos en el sistema"""
    
    print("=" * 80)
    print("VERIFICACIÓN DE INTEGRIDAD DE ARCHIVOS - NIVEL SENIOR")
    print("=" * 80)
    print()
    
    errores = []
    warnings = []
    
    # 1. Verificar propuestas de curso
    print("1. VERIFICANDO PROPUESTAS DE CURSO...")
    print("-" * 80)
    
    cursos_con_propuesta = LegacyCurso.objects.filter(
        propuesta_curso__isnull=False
    ).exclude(propuesta_curso='')
    
    total_propuestas = cursos_con_propuesta.count()
    propuestas_ok = 0
    propuestas_error = 0
    
    for curso in cursos_con_propuesta:
        ruta_bd = curso.propuesta_curso
        ruta_fisica = os.path.join(settings.MEDIA_ROOT, ruta_bd)
        
        if os.path.exists(ruta_fisica):
            propuestas_ok += 1
            print(f"✅ {curso.codigo_sence} - {curso.nombre_curso[:50]}")
            print(f"   Archivo: {ruta_bd}")
        else:
            propuestas_error += 1
            error_msg = f"❌ FALTA: {curso.codigo_sence} - {curso.nombre_curso}"
            print(error_msg)
            print(f"   Ruta BD: {ruta_bd}")
            print(f"   Ruta física: {ruta_fisica}")
            errores.append({
                'tipo': 'propuesta_curso',
                'codigo': curso.codigo_sence,
                'nombre': curso.nombre_curso,
                'ruta_bd': ruta_bd,
                'ruta_fisica': ruta_fisica
            })
    
    print()
    print(f"Total propuestas: {total_propuestas}")
    print(f"✅ Encontradas: {propuestas_ok}")
    print(f"❌ Faltantes: {propuestas_error}")
    print()
    
    # 2. Verificar informes de cierre
    print("2. VERIFICANDO INFORMES DE CIERRE...")
    print("-" * 80)
    
    versiones_con_informe = LegacyVersionCurso.objects.filter(
        informe_cierre__isnull=False
    ).exclude(informe_cierre='')
    
    total_informes = versiones_con_informe.count()
    informes_ok = 0
    informes_error = 0
    
    for version in versiones_con_informe:
        ruta_bd = version.informe_cierre
        ruta_fisica = os.path.join(settings.MEDIA_ROOT, ruta_bd)
        
        if os.path.exists(ruta_fisica):
            informes_ok += 1
            print(f"✅ {version.codigo_curso} - {version.curso.nombre_curso[:50]}")
            print(f"   Archivo: {ruta_bd}")
        else:
            informes_error += 1
            error_msg = f"❌ FALTA: {version.codigo_curso} - {version.curso.nombre_curso}"
            print(error_msg)
            print(f"   Ruta BD: {ruta_bd}")
            print(f"   Ruta física: {ruta_fisica}")
            errores.append({
                'tipo': 'informe_cierre',
                'codigo': version.codigo_curso,
                'nombre': version.curso.nombre_curso,
                'ruta_bd': ruta_bd,
                'ruta_fisica': ruta_fisica
            })
    
    print()
    print(f"Total informes: {total_informes}")
    print(f"✅ Encontrados: {informes_ok}")
    print(f"❌ Faltantes: {informes_error}")
    print()
    
    # 3. Verificar diplomas
    print("3. VERIFICANDO DIPLOMAS...")
    print("-" * 80)
    
    inscripciones_con_diploma = LegacyInscripcion.objects.filter(
        diplomas__isnull=False
    ).exclude(diplomas='')
    
    total_diplomas = inscripciones_con_diploma.count()
    diplomas_ok = 0
    diplomas_error = 0
    
    for inscripcion in inscripciones_con_diploma[:20]:  # Primeros 20 para no saturar
        ruta_bd = inscripcion.diplomas
        ruta_fisica = os.path.join(settings.MEDIA_ROOT, ruta_bd)
        
        if os.path.exists(ruta_fisica):
            diplomas_ok += 1
        else:
            diplomas_error += 1
            warnings.append({
                'tipo': 'diploma',
                'inscripcion_id': inscripcion.inscripcion_id,
                'ruta_bd': ruta_bd
            })
    
    print(f"Total diplomas (muestra de 20): {min(20, total_diplomas)}")
    print(f"✅ Encontrados: {diplomas_ok}")
    print(f"❌ Faltantes: {diplomas_error}")
    print()
    
    # 4. Listar archivos huérfanos (sin referencia en BD)
    print("4. VERIFICANDO ARCHIVOS HUÉRFANOS...")
    print("-" * 80)
    
    propuestas_dir = os.path.join(settings.MEDIA_ROOT, 'cursos/propuestas')
    if os.path.exists(propuestas_dir):
        archivos_fisicos = set(os.listdir(propuestas_dir))
        archivos_bd = set([
            os.path.basename(c.propuesta_curso) 
            for c in cursos_con_propuesta
        ])
        
        huerfanos = archivos_fisicos - archivos_bd
        
        if huerfanos:
            print(f"⚠️  Encontrados {len(huerfanos)} archivos sin referencia en BD:")
            for archivo in sorted(huerfanos):
                print(f"   - {archivo}")
                warnings.append({
                    'tipo': 'huerfano',
                    'archivo': archivo,
                    'directorio': 'cursos/propuestas'
                })
        else:
            print("✅ No hay archivos huérfanos")
    
    print()
    
    # RESUMEN FINAL
    print("=" * 80)
    print("RESUMEN FINAL")
    print("=" * 80)
    print(f"Total errores críticos: {len(errores)}")
    print(f"Total warnings: {len(warnings)}")
    print()
    
    if errores:
        print("❌ ERRORES CRÍTICOS ENCONTRADOS:")
        for error in errores:
            print(f"   - {error['tipo']}: {error['codigo']} - {error['nombre'][:50]}")
            print(f"     Ruta BD: {error['ruta_bd']}")
    else:
        print("✅ NO SE ENCONTRARON ERRORES CRÍTICOS")
    
    print()
    
    if warnings:
        print(f"⚠️  {len(warnings)} WARNINGS (archivos huérfanos, etc.)")
    
    print()
    print("=" * 80)
    
    return len(errores) == 0

if __name__ == '__main__':
    try:
        exito = verificar_archivos()
        sys.exit(0 if exito else 1)
    except Exception as e:
        print(f"ERROR FATAL: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(2)
