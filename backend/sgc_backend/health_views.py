from django.http import JsonResponse
from django.views import View
from django.db import connection


class HealthCheckView(View):
    def get(self, request):
        try:
            # Verificar conexión a base de datos
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1")
                db_status = "healthy"
        except Exception:
            db_status = "unhealthy"
        
        return JsonResponse({
            "status": "healthy" if db_status == "healthy" else "unhealthy",
            "database": db_status,
            "service": "sgc-backend"
        })
