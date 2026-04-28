from django.contrib import admin

from .models import LegacyEmpresa


@admin.register(LegacyEmpresa)
class LegacyEmpresaAdmin(admin.ModelAdmin):
    list_display = ("rut_empresa", "razon_social", "cliente_id", "rut_usuario_representante")
    search_fields = ("rut_empresa", "razon_social", "rut_usuario_representante")
    list_filter = ("cliente_id",)
    ordering = ("rut_empresa",)
