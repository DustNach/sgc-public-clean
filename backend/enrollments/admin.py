from django.contrib import admin

from .models import LegacyRegistro, LegacyInscripcion


@admin.register(LegacyRegistro)
class LegacyRegistroAdmin(admin.ModelAdmin):
    list_display = (
        "id_registro",
        "razon_social",
        "rut_empresa",
        "nombre_curso",
        "estado_curso",
        "estado_pago",
        "fecha_inicio",
        "fecha_fin",
    )
    search_fields = ("razon_social", "rut_empresa", "nombre_curso", "codigo_sence")
    list_filter = ("estado_curso", "estado_pago", "es_individual", "diplomas")
    ordering = ("id_registro",)


@admin.register(LegacyInscripcion)
class LegacyInscripcionAdmin(admin.ModelAdmin):
    list_display = (
        "rut_usuario", 
        "codigo_curso", 
        "rut_empresa", 
        "get_usuario_nombre",
        "get_empresa_nombre",
        "get_curso_nombre",
        "diplomas", 
        "credencial",
        "has_diplomas_file",
        "has_credencial_file"
    )
    search_fields = ("rut_usuario", "rut_empresa", "codigo_curso")
    list_filter = ("codigo_curso", "rut_empresa")
    ordering = ("rut_usuario", "codigo_curso", "rut_empresa")
    
    # Configuración de campos editables
    fields = (
        "rut_usuario",
        "codigo_curso", 
        "rut_empresa",
        "diplomas",
        "credencial"
    )
    
    # Habilitar todas las operaciones
    list_display_links = ("rut_usuario", "codigo_curso", "rut_empresa")
    
    def has_add_permission(self, request):
        return request.user.is_superuser
    
    def has_change_permission(self, request, obj=None):
        return request.user.is_superuser
    
    def has_delete_permission(self, request, obj=None):
        return request.user.is_superuser
    
    # Métodos para mostrar información adicional
    def get_usuario_nombre(self, obj):
        from django.db import connection
        try:
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT nombres, apellidos 
                    FROM usuario 
                    WHERE rut_usuario = %s
                """, [obj.rut_usuario])
                result = cursor.fetchone()
                if result:
                    return f"{result[0]} {result[1]}"
        except:
            pass
        return "No encontrado"
    get_usuario_nombre.short_description = "Nombre Usuario"
    
    def get_empresa_nombre(self, obj):
        from django.db import connection
        try:
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT razon_social 
                    FROM empresa 
                    WHERE rut_empresa = %s
                """, [obj.rut_empresa])
                result = cursor.fetchone()
                if result:
                    return result[0]
        except:
            pass
        return "No encontrada"
    get_empresa_nombre.short_description = "Empresa"
    
    def get_curso_nombre(self, obj):
        from django.db import connection
        try:
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT nombre_curso 
                    FROM curso 
                    WHERE codigo_curso = %s
                """, [obj.codigo_curso])
                result = cursor.fetchone()
                if result:
                    return result[0]
        except:
            pass
        return "No encontrado"
    get_curso_nombre.short_description = "Curso"
    
    def has_diplomas_file(self, obj):
        if obj.diplomas:
            import os
            return os.path.exists(f"/app/media/{obj.diplomas}")
        return False
    has_diplomas_file.short_description = "Diploma Existe"
    has_diplomas_file.boolean = True
    
    def has_credencial_file(self, obj):
        if obj.credencial:
            import os
            return os.path.exists(f"/app/media/{obj.credencial}")
        return False
    has_credencial_file.short_description = "Credencial Existe"
    has_credencial_file.boolean = True
    
    # Acciones personalizadas
    actions = ['eliminar_diplomas', 'eliminar_credencial', 'ver_archivos']
    
    def eliminar_diplomas(self, request, queryset):
        from django.db import connection
        import os
        
        count = 0
        for obj in queryset:
            if obj.diplomas:
                full_path = f"/app/media/{obj.diplomas}"
                if os.path.exists(full_path):
                    os.remove(full_path)
                
                # Limpiar referencia en BD
                with connection.cursor() as cursor:
                    cursor.execute("""
                        UPDATE inscripcion 
                        SET diplomas = NULL 
                        WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
                    """, [obj.rut_usuario, obj.codigo_curso, obj.rut_empresa])
                
                count += 1
        
        self.message_user(request, f"{count} diplomas eliminados exitosamente.")
    eliminar_diplomas.short_description = "Eliminar diplomas seleccionados"
    
    def eliminar_credencial(self, request, queryset):
        from django.db import connection
        import os
        
        count = 0
        for obj in queryset:
            if obj.credencial:
                full_path = f"/app/media/{obj.credencial}"
                if os.path.exists(full_path):
                    os.remove(full_path)
                
                # Limpiar referencia en BD
                with connection.cursor() as cursor:
                    cursor.execute("""
                        UPDATE inscripcion 
                        SET credencial = NULL 
                        WHERE rut_usuario = %s AND codigo_curso = %s AND rut_empresa = %s
                    """, [obj.rut_usuario, obj.codigo_curso, obj.rut_empresa])
                
                count += 1
        
        self.message_user(request, f"{count} credenciales eliminadas exitosamente.")
    eliminar_credencial.short_description = "Eliminar credenciales seleccionadas"
    
    def ver_archivos(self, request, queryset):
        from django.db import connection
        import os
        
        for obj in queryset:
            info = []
            if obj.diplomas:
                full_path = f"/app/media/{obj.diplomas}"
                exists = os.path.exists(full_path)
                size = os.path.getsize(full_path) if exists else 0
                info.append(f"Diploma: {'✅' if exists else '❌'} ({size} bytes)")
            
            if obj.credencial:
                full_path = f"/app/media/{obj.credencial}"
                exists = os.path.exists(full_path)
                size = os.path.getsize(full_path) if exists else 0
                info.append(f"Credencial: {'✅' if exists else '❌'} ({size} bytes)")
            
            if info:
                self.message_user(request, f"{obj.rut_usuario} - {', '.join(info)}")
    
    ver_archivos.short_description = "Ver estado de archivos"
    
    # Personalizar el formulario de edición
    def get_form(self, request, obj=None, **kwargs):
        form = super().get_form(request, obj, **kwargs)
        
        # Añadir ayuda para los campos de archivo
        if obj and obj.diplomas:
            form.base_fields['diplomas'].help_text = f"Archivo actual: {obj.diplomas}"
        
        if obj and obj.credencial:
            form.base_fields['credencial'].help_text = f"Archivo actual: {obj.credencial}"
        
        return form
