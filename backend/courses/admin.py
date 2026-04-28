from django.contrib import admin

from .models import LegacyCategoria, LegacyCurso, LegacyVersionCurso


@admin.register(LegacyCategoria)
class LegacyCategoriaAdmin(admin.ModelAdmin):
    list_display = ("categoria_id", "nombre_categoria")
    search_fields = ("nombre_categoria",)


@admin.register(LegacyCurso)
class LegacyCursoAdmin(admin.ModelAdmin):
    list_display = ("codigo_sence", "nombre_curso", "modalidad", "categoria")
    search_fields = ("codigo_sence", "nombre_curso")
    list_filter = ("modalidad", "categoria")
    ordering = ("codigo_sence",)


@admin.register(LegacyVersionCurso)
class LegacyVersionCursoAdmin(admin.ModelAdmin):
    list_display = ("codigo_curso", "curso", "fecha_inicio", "fecha_fin")
    search_fields = ("codigo_curso", "curso__nombre_curso")
    list_filter = ("fecha_inicio", "fecha_fin", "curso__categoria")
    ordering = ("codigo_curso",)
