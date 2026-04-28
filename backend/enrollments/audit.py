# author: Javier Ignacio Loncon Barria
"""Modelo de auditoría para registros."""
from django.db import models


class RegistroAuditLog(models.Model):
    """Log de auditoría para cambios en registros.
    
    Registra todos los cambios realizados en los registros de seguimiento
    para trazabilidad y cumplimiento normativo.
    """
    
    ACCION_CREATE = "CREATE"
    ACCION_UPDATE = "UPDATE"
    ACCION_DELETE = "DELETE"
    
    ACCION_CHOICES = [
        (ACCION_CREATE, "Crear"),
        (ACCION_UPDATE, "Actualizar"),
        (ACCION_DELETE, "Eliminar"),
    ]
    
    id = models.BigAutoField(primary_key=True)
    id_registro = models.BigIntegerField(db_index=True)
    usuario = models.CharField(max_length=50)
    accion = models.CharField(max_length=20, choices=ACCION_CHOICES)
    campo_modificado = models.CharField(max_length=100, null=True, blank=True)
    valor_anterior = models.TextField(null=True, blank=True)
    valor_nuevo = models.TextField(null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=500, null=True, blank=True)
    
    class Meta:
        db_table = "registro_audit_log"
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['id_registro', '-timestamp']),
            models.Index(fields=['usuario', '-timestamp']),
        ]
    
    def __str__(self):
        return f"{self.accion} - Registro {self.id_registro} - {self.usuario} - {self.timestamp}"
