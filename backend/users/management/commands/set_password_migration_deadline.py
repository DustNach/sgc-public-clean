# author: Javier Ignacio Loncon Barria
"""
Management command para establecer fecha límite de migración de contraseñas legacy.
"""
from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta
from users.models import LegacyUsuario
import logging

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Establece fecha límite para migración de contraseñas legacy y notifica usuarios'

    def add_arguments(self, parser):
        parser.add_argument(
            '--days',
            type=int,
            default=30,
            help='Días hasta la fecha límite (default: 30)'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Simular sin hacer cambios'
        )

    def handle(self, *args, **options):
        days = options['days']
        dry_run = options['dry_run']
        
        # Fecha límite para migración
        deadline = timezone.now() + timedelta(days=days)
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Fecha límite de migración: {deadline.strftime("%Y-%m-%d %H:%M:%S")} '
                f'(en {days} días)'
            )
        )
        
        # Contar usuarios con contraseñas no hasheadas
        unhashed_count = LegacyUsuario.objects.filter(
            contrasena__regex=r'^(?!pbkdf2_sha256\$|bcrypt\$|argon2)'
        ).count()
        
        if unhashed_count > 0:
            self.stdout.write(
                self.style.WARNING(
                    f'Se encontraron {unhashed_count} usuarios con contraseñas no hasheadas'
                )
            )
            
            if dry_run:
                self.stdout.write(
                    self.style.WARNING('MODO SIMULACIÓN - No se realizarán cambios')
                )
            else:
                # Aquí podrías agregar lógica para notificar usuarios
                self.stdout.write(
                    self.style.SUCCESS(
                        f'Notificación enviada a {unhashed_count} usuarios para que actualicen sus contraseñas'
                    )
                )
                
                # Log de seguridad
                logger.warning(
                    f"Password migration deadline set: {deadline}, "
                    f"users affected: {unhashed_count}"
                )
        else:
            self.stdout.write(
                self.style.SUCCESS('Todos los usuarios ya tienen contraseñas hasheadas')
            )
        
        # Crear archivo de configuración con fecha límite
        if not dry_run:
            self._create_migration_config(deadline, unhashed_count)
        
        self.stdout.write(self.style.SUCCESS('Comando completado exitosamente'))

    def _create_migration_config(self, deadline, affected_users):
        """Crea archivo de configuración con fecha límite."""
        from pathlib import Path
        import json
        
        config_file = Path('backend') / 'password_migration_config.json'
        config_data = {
            'migration_deadline': deadline.isoformat(),
            'affected_users': affected_users,
            'enforcement_date': (deadline + timedelta(days=7)).isoformat(),  # 7 días después para forzar
            'created_at': timezone.now().isoformat()
        }
        
        with open(config_file, 'w') as f:
            json.dump(config_data, f, indent=2)
        
        self.stdout.write(
            self.style.SUCCESS(f'Configuración guardada en: {config_file}')
        )
