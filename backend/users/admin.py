from django.contrib import admin

from .models import LegacyTipoUsuario, LegacyUsuario


@admin.register(LegacyTipoUsuario)
class LegacyTipoUsuarioAdmin(admin.ModelAdmin):
    list_display = ("id_tipo_usuario", "nombre_tipo_usuario")
    search_fields = ("nombre_tipo_usuario",)


@admin.register(LegacyUsuario)
class LegacyUsuarioAdmin(admin.ModelAdmin):
    list_display = ("rut_usuario", "nombres", "apellidos", "correo", "telefono", "tipo_usuario")
    search_fields = ("rut_usuario", "nombres", "apellidos", "correo", "telefono")
    list_filter = ("tipo_usuario",)
    ordering = ("rut_usuario",)
