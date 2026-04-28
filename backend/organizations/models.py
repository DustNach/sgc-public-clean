# author: Javier Ignacio Loncon Barria
from django.db import models


class LegacyCliente(models.Model):
    cliente_id = models.IntegerField(db_column="cliente_id", primary_key=True)
    nombre_cliente = models.CharField(db_column="nombre_cliente", max_length=100)

    class Meta:
        managed = False
        db_table = "cliente"
        ordering = ['cliente_id']


class LegacyEmpresa(models.Model):
    rut_empresa = models.CharField(db_column="rut_empresa", primary_key=True, max_length=12)
    razon_social = models.CharField(db_column="razon_social", max_length=150)
    cliente = models.ForeignKey(
        LegacyCliente,
        db_column="cliente_id",
        on_delete=models.DO_NOTHING,
        related_name="empresas",
        blank=True,
        null=True,
    )
    rut_usuario_representante = models.CharField(
        db_column="rut_usuario_representante",
        max_length=12,
        blank=True,
        null=True,
    )

    class Meta:
        managed = False
        db_table = "empresa"
        ordering = ['rut_empresa']
    
    def delete(self, using=None, keep_parents=False):
        """
        Eliminar empresa y sus inscripciones relacionadas para evitar
        restricciones de integridad referencial.
        """
        from django.db import connection
        
        try:
            # Eliminar inscripciones relacionadas primero
            with connection.cursor() as cursor:
                cursor.execute(
                    "DELETE FROM inscripcion WHERE rut_empresa = %s",
                    [self.rut_empresa]
                )
                print(f"Eliminadas inscripciones de la empresa {self.rut_empresa}")
            
            # Luego eliminar la empresa
            super().delete(using=using, keep_parents=keep_parents)
            print(f"Empresa {self.rut_empresa} eliminada exitosamente")
            
        except Exception as e:
            print(f"Error eliminando empresa {self.rut_empresa}: {str(e)}")
            raise
