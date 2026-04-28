# author: Javier Loncon Barria
from django.db import models
from django.contrib.auth.hashers import make_password, check_password


class LegacyTipoUsuario(models.Model):
    id_tipo_usuario = models.BigAutoField(db_column="id_tipo_usuario", primary_key=True)
    nombre_tipo_usuario = models.CharField(db_column="nombre_tipo_usuario", max_length=50)

    class Meta:
        managed = False
        db_table = "tipo_usuario"
        ordering = ['id_tipo_usuario']


class LegacyUsuario(models.Model):
    rut_usuario = models.CharField(db_column="rut_usuario", primary_key=True, max_length=12)
    contrasena = models.CharField(db_column="contrasena", max_length=500)
    nombres = models.CharField(db_column="nombres", max_length=100)
    apellidos = models.CharField(db_column="apellidos", max_length=100)
    telefono = models.CharField(db_column="telefono", max_length=20, blank=True, null=True)
    correo = models.CharField(db_column="correo", max_length=100, blank=True, null=True)
    tipo_usuario = models.ForeignKey(
        LegacyTipoUsuario,
        db_column="id_tipo_usuario",
        on_delete=models.DO_NOTHING,
        related_name="usuarios",
    )

    class Meta:
        managed = False
        db_table = "usuario"
        ordering = ['rut_usuario']

    def set_password(self, raw_password):
        """Hash y guarda la contraseña."""
        self.contrasena = make_password(raw_password)

    def check_password(self, raw_password):
        """Verifica si la contraseña coincide con el hash almacenado."""
        # Si la contraseña no está hasheada (legacy), comparar directamente
        if not self.contrasena.startswith('pbkdf2_sha256$') and \
           not self.contrasena.startswith('bcrypt$') and \
           not self.contrasena.startswith('argon2'):
            # Contraseña legacy en texto plano
            return self.contrasena == raw_password
        # Contraseña hasheada, usar check_password de Django
        return check_password(raw_password, self.contrasena)

    def is_password_hashed(self):
        """Verifica si la contraseña está hasheada."""
        return self.contrasena.startswith('pbkdf2_sha256$') or \
               self.contrasena.startswith('bcrypt$') or \
               self.contrasena.startswith('argon2')
