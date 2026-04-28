import os

from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "sgc_backend.settings")

app = Celery("sgc_backend")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()

# Ensure env-based configuration is actually applied even if Django settings do not
# define CELERY_* values explicitly.
app.conf.broker_url = os.environ.get("CELERY_BROKER_URL", "redis://redis:6379/0")
app.conf.result_backend = os.environ.get(
    "CELERY_RESULT_BACKEND",
    "redis://redis:6379/0",
)

