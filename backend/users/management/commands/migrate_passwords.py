"""
Script de migración para hashear contraseñas en texto plano.
Uso: python manage.py migrate_passwords
"""
from django.core.management.base import BaseCommand
from users.models import LegacyUsuario


class Command(BaseCommand):
    help = 'Migra contraseñas en texto plano a formato hasheado'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Simula la migración sin guardar cambios',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        
        usuarios = LegacyUsuario.objects.all()
        total = usuarios.count()
        migrated = 0
        already_hashed = 0
        
        self.stdout.write(f"Analizando {total} usuarios...")
        
        for usuario in usuarios:
            if usuario.is_password_hashed():
                already_hashed += 1
                continue
            
            # Contraseña en texto plano, hashearla
            old_password = usuario.contrasena
            
            if not dry_run:
                usuario.set_password(old_password)
                usuario.save()
            
            migrated += 1
            self.stdout.write(
                self.style.SUCCESS(
                    f"{'[DRY-RUN] ' if dry_run else ''}Migrado: {usuario.rut_usuario}"
                )
            )
        
        self.stdout.write("\n" + "="*50)
        self.stdout.write(f"Total usuarios: {total}")
        self.stdout.write(f"Ya hasheados: {already_hashed}")
        self.stdout.write(
            self.style.SUCCESS(
                f"{'Serían migrados' if dry_run else 'Migrados'}: {migrated}"
            )
        )
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    "\nEsto fue una simulación. Ejecuta sin --dry-run para aplicar cambios."
                )
            )
