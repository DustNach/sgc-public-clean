from django.core.management.base import BaseCommand
from django.contrib.auth.models import User

from accounts.utils import normalize_rut
from users.models import LegacyUsuario


class Command(BaseCommand):
    help = "Migra contraseñas desde la tabla legacy `usuario` a usuarios Django (auth_user) usando hashing seguro."

    def handle(self, *args, **options):
        total = 0
        created_users = 0
        updated_passwords = 0

        for legacy_user in LegacyUsuario.objects.select_related("tipo_usuario").all():
            total += 1

            normalized_rut = normalize_rut(legacy_user.rut_usuario)
            if not normalized_rut:
                self.stdout.write(
                    self.style.WARNING(
                        f"Omitiendo usuario legacy con RUT vacio: {legacy_user.rut_usuario!r}"
                    )
                )
                continue

            user, created = User.objects.get_or_create(
                username=normalized_rut,
                defaults={
                    "first_name": legacy_user.nombres,
                    "last_name": legacy_user.apellidos,
                    "email": legacy_user.correo or "",
                    "is_active": True,
                },
            )

            if created:
                created_users += 1

            if created or not user.has_usable_password():
                # Sincronizamos la contraseñas legacy al hash seguro de Django
                user.set_password(legacy_user.contrasena or "")
                user.save(update_fields=["password"])
                updated_passwords += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Procesados {total} usuarios legacy. "
                f"Creados {created_users} usuarios Django, "
                f"actualizadas contraseñas para {updated_passwords} usuarios."
            )
        )
