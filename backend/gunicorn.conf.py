"""
Configuración de Gunicorn para SGC Backend
Optimizada para producción con manejo de concurrencia
"""
import multiprocessing

# Número de workers (2-4 x CPU cores)
workers = 4

# Tipo de worker (sync para Django estándar)
worker_class = 'sync'

# Threads por worker
threads = 2

# Timeout para requests (30 segundos)
timeout = 30

# Keep alive
keepalive = 5

# Max requests por worker antes de restart (previene memory leaks)
max_requests = 1000
max_requests_jitter = 50

# Logging
accesslog = '-'
errorlog = '-'
loglevel = 'info'

# Bind
bind = '0.0.0.0:8000'

# Graceful timeout
graceful_timeout = 30

# Preload app (mejora performance)
preload_app = True
