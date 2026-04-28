#!/usr/bin/env python3
"""
Script para diagnosticar y corregir el problema de representantes de empresas
Author: Javier Loncon Barria - Senior Analysis
"""

import os
import sys
import django

# Configurar Django
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'sgc_backend.settings')
django.setup()

from organizations.models import LegacyEmpresa
from users.models import LegacyUsuario, LegacyTipoUsuario

def diagnosticar_representantes():
    """Diagnosticar el estado actual de representantes de empresas"""
    print("=== DIAGNÓSTICO DE REPRESENTANTES DE EMPRESAS ===\n")
    
    # 1. Ver todos los usuarios con rol "Cliente" (EMPRESA)
    print("1. USUARIOS CON ROL 'CLIENTE' (EMPRESA):")
    try:
        tipo_cliente = LegacyTipoUsuario.objects.get(nombre_tipo_usuario="Cliente")
        usuarios_cliente = LegacyUsuario.objects.filter(tipo_usuario=tipo_cliente)
        
        for usuario in usuarios_cliente:
            print(f"   - RUT: {usuario.rut_usuario}, Nombre: {usuario.nombres} {usuario.apellidos}")
    except LegacyTipoUsuario.DoesNotExist:
        print("   ❌ No existe el tipo de usuario 'Cliente'")
    
    print()
    
    # 2. Ver empresas y sus representantes
    print("2. EMPRESAS Y SUS REPRESENTANTES:")
    empresas = LegacyEmpresa.objects.all()
    
    con_representante = 0
    sin_representante = 0
    
    for empresa in empresas:
        if empresa.rut_usuario_representante:
            print(f"   ✅ {empresa.rut_empresa} - {empresa.razon_social[:50]}... -> Representante: {empresa.rut_usuario_representante}")
            con_representante += 1
        else:
            print(f"   ❌ {empresa.rut_empresa} - {empresa.razon_social[:50]}... -> SIN REPRESENTANTE")
            sin_representante += 1
    
    print(f"\n   📊 Total empresas: {empresas.count()}")
    print(f"   📊 Con representante: {con_representante}")
    print(f"   📊 Sin representante: {sin_representante}")
    
    print()
    
    # 3. Ver específicamente el RUT 19.111.111-7
    print("3. VERIFICACIÓN USUARIO RUT 19.111.111-7:")
    try:
        usuario_especifico = LegacyUsuario.objects.get(rut_usuario="19.111.111-7")
        print(f"   ✅ Usuario encontrado: {usuario_especifico.nombres} {usuario_especifico.apellidos}")
        print(f"   📋 Tipo: {usuario_especifico.tipo_usuario.nombre_tipo_usuario}")
        
        # Ver empresas donde es representante
        empresas_representadas = LegacyEmpresa.objects.filter(rut_usuario_representante="19.111.111-7")
        print(f"   🏢 Empresas donde representa: {empresas_representadas.count()}")
        
        for emp in empresas_representadas:
            print(f"      - {emp.rut_empresa} - {emp.razon_social}")
            
    except LegacyUsuario.DoesNotExist:
        print("   ❌ Usuario RUT 19.111.111-7 no encontrado")
    
    print()
    
    # 4. Verificar si hay empresas con representante pero el usuario no existe
    print("4. VERIFICACIÓN DE INTEGRIDAD:")
    empresas_con_rep = LegacyEmpresa.objects.exclude(rut_usuario_representante__isnull=True).exclude(rut_usuario_representante='')
    
    for empresa in empresas_con_rep:
        try:
            usuario = LegacyUsuario.objects.get(rut_usuario=empresa.rut_usuario_representante)
        except LegacyUsuario.DoesNotExist:
            print(f"   ⚠️  Empresa {empresa.razon_social} tiene representante {empresa.rut_usuario_representante} pero el usuario no existe")

def asignar_representante_demo():
    """Asignar el RUT 19.111.111-7 como representante de algunas empresas de demostración"""
    print("\n=== ASIGNACIÓN DE REPRESENTANTE (DEMO) ===")
    
    try:
        usuario = LegacyUsuario.objects.get(rut_usuario="19.111.111-7")
        print(f"✅ Usuario encontrado: {usuario.nombres} {usuario.apellidos}")
        
        # Empresas de ejemplo para asignar
        empresas_demo = [
            "76724220-7",  # Ejemplo RUT empresa
            "76887610-4",  # Ejemplo RUT empresa
        ]
        
        for rut_empresa in empresas_demo:
            try:
                empresa = LegacyEmpresa.objects.get(rut_empresa=rut_empresa)
                empresa.rut_usuario_representante = "19.111.111-7"
                empresa.save()
                print(f"✅ Asignado representante a: {empresa.razon_social}")
            except LegacyEmpresa.DoesNotExist:
                print(f"❌ Empresa {rut_empresa} no encontrada")
                
    except LegacyUsuario.DoesNotExist:
        print("❌ Usuario RUT 19.111.111-7 no encontrado")

if __name__ == "__main__":
    diagnosticar_representantes()
    
    # Preguntar si se quiere hacer la corrección de demo
    respuesta = input("\n¿Quieres asignar el usuario 19.111.111-7 como representante de algunas empresas de demo? (s/n): ")
    if respuesta.lower() == 's':
        asignar_representante_demo()
    
    print("\n=== FIN DEL DIAGNÓSTICO ===")
