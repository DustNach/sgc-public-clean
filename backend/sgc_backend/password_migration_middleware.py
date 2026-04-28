# author: Javier Ignacio Loncon Barria
"""
Middleware para forzar actualización de contraseñas legacy.
"""
from django.http import JsonResponse
from django.utils import timezone
from django.utils.deprecation import MiddlewareMixin
from pathlib import Path
import json
import logging

logger = logging.getLogger('security')


class PasswordMigrationMiddleware(MiddlewareMixin):
    """
    Middleware para forzar migración de contraseñas legacy después de fecha límite.
    """
    
    def process_request(self, request):
        """
        Verifica si el usuario necesita actualizar su contraseña legacy.
        """
        path = request.path
        
        # Solo aplicar a endpoints de autenticación y usuarios autenticados
        if not path.startswith('/api/') or path == '/api/v1/auth/login/':
            return None
            
        # Obtener configuración de migración
        migration_config = self._get_migration_config()
        if not migration_config:
            return None
            
        deadline = timezone.datetime.fromisoformat(
            migration_config['migration_deadline'].replace('Z', '+00:00')
        )
        enforcement_date = timezone.datetime.fromisoformat(
            migration_config['enforcement_date'].replace('Z', '+00:00')
        )
        
        now = timezone.now()
        
        # Si ya pasó la fecha de forzado, denegar acceso a usuarios con contraseñas legacy
        if now > enforcement_date:
            return self._check_legacy_password(request, now, enforcement_date)
        
        # Si estamos en período de advertencia, agregar headers
        if now > deadline:
            response = self._check_legacy_password(request, now, enforcement_date)
            if response is None:
                # Permitir acceso pero con advertencia
                request.META['X-Password-Upgrade-Required'] = 'true'
                request.META['X-Password-Upgrade-Deadline'] = enforcement_date.isoformat()
            return response
            
        return None
    
    def _get_migration_config(self):
        """Obtiene configuración de migración desde archivo."""
        try:
            config_file = Path('backend') / 'password_migration_config.json'
            if config_file.exists():
                with open(config_file, 'r') as f:
                    return json.load(f)
        except Exception as e:
            logger.error(f"Error reading migration config: {str(e)}")
        return None
    
    def _check_legacy_password(self, request, now, enforcement_date):
        """
        Verifica si el usuario tiene contraseña legacy y toma acción correspondiente.
        """
        try:
            from rest_framework_simplejwt.authentication import JWTAuthentication
            from rest_framework_simplejwt.exceptions import InvalidToken
            from users.models import LegacyUsuario
            
            jwt_auth = JWTAuthentication()
            auth_result = jwt_auth.authenticate(request)
            
            if auth_result is None:
                return None
                
            user, token = auth_result
            user_id = token.payload.get('user_id')
            
            # Buscar usuario legacy correspondiente
            try:
                legacy_user = LegacyUsuario.objects.get(
                    rut_usuario=user.username
                )
                
                # Verificar si tiene contraseña no hasheada
                if not legacy_user.is_password_hashed():
                    if now > enforcement_date:
                        logger.warning(
                            f"Access denied - User {user_id} with legacy password after deadline"
                        )
                        return JsonResponse({
                            'detail': 'Tu contraseña necesita ser actualizada. Por favor contacta al administrador.',
                            'code': 'password_upgrade_required',
                            'deadline': enforcement_date.isoformat()
                        }, status=403)
                    else:
                        logger.info(
                            f"Warning - User {user_id} with legacy password should upgrade"
                        )
                        
            except LegacyUsuario.DoesNotExist:
                pass
                
        except InvalidToken:
            pass
        except Exception as e:
            logger.error(f"Error in password migration middleware: {str(e)}")
            
        return None
