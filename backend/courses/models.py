# author: Javier Ignacio Loncon Barria
from django.db import models


class LegacyCategoria(models.Model):
    categoria_id = models.AutoField(db_column="categoria_id", primary_key=True)
    nombre_categoria = models.CharField(db_column="nombre_categoria", max_length=100)

    class Meta:
        managed = False
        db_table = "categoria"
        ordering = ['categoria_id']


class LegacyCurso(models.Model):
    codigo_sence = models.BigIntegerField(db_column="codigo_sence", primary_key=True)
    nombre_curso = models.CharField(db_column="nombre_curso", max_length=200)
    modalidad = models.CharField(db_column="modalidad", max_length=100)
    categoria = models.ForeignKey(
        LegacyCategoria,
        db_column="categoria_id",
        on_delete=models.DO_NOTHING,
        related_name="cursos",
    )
    propuesta_curso = models.CharField(
        db_column="propuesta_curso",
        max_length=900,
        blank=True,
        null=True,
    )

    class Meta:
        managed = False
        db_table = "curso"
        ordering = ['codigo_sence']


class LegacyVersionCurso(models.Model):
    codigo_curso = models.IntegerField(db_column="codigo_curso", primary_key=True)
    curso = models.ForeignKey(
        LegacyCurso,
        db_column="codigo_sence",
        to_field="codigo_sence",
        on_delete=models.DO_NOTHING,
        related_name="versiones",
    )
    fecha_inicio = models.DateField(db_column="fecha_inicio", blank=True, null=True)
    fecha_fin = models.DateField(db_column="fecha_fin", blank=True, null=True)
    informe_cierre = models.CharField(
        db_column="informe_cierre",
        max_length=900,
        blank=True,
        null=True,
    )

    class Meta:
        managed = False
        db_table = "version_curso"
        ordering = ['codigo_curso']
