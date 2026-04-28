# SGC SYC Chile — Sistema de Gestión de Capacitación

**Trabajo freelance · Nov 2025 – Mar 2026 · ~560 horas**

Sistema empresarial de gestión de capacitaciones desarrollado para **SYC Chile**, empresa de capacitación y consultoría. En producción activa en [sgc.sycchile.com](https://sgc.sycchile.com).

---

## Stack Técnico

| Capa | Tecnología |
|---|---|
| **Frontend** | React 18 · TypeScript 5.8 · Tailwind CSS · Zod |
| **Backend** | Django 5.2 · Django REST Framework · Celery |
| **Base de datos** | PostgreSQL 15 · Redis 7 |
| **Infraestructura** | Docker · Traefik · Dokploy · SSL automático |
| **Autenticación** | JWT (SimpleJWT) con rotación automática |

---

## Métricas de Producción

- **29 clientes** empresariales (AQUACHILE, AUSTRALIS, CAMANCHACA, MOWI y otros)
- **47 empresas** en el sistema
- **3,570 participantes** registrados
- **3,957 inscripciones** activas
- **Auditoría OWASP Top 10**: 8.5/10 · 0 vulnerabilidades críticas

---

## Arquitectura

```
┌─────────────────┐     ┌──────────────────┐     ┌──────────────┐
│  React 18 SPA   │────▶│  Django REST API │────▶│ PostgreSQL   │
│  TypeScript     │     │  + Celery tasks  │     │ + Redis      │
└─────────────────┘     └──────────────────┘     └──────────────┘
         │                       │
         └──── Traefik ──────────┘
              (Reverse proxy + SSL)
```

**Decisiones de diseño:**
- **Django sobre FastAPI**: ORM maduro + admin integrado → MVP en 3 semanas con modelos legacy (`managed=False`)
- **Multi-tenant con row-level security**: middleware personalizado filtra por empresa en cada request
- **JWT con rotación automática**: 30min access token, 7 días refresh token
- **Docker multi-stage builds**: imagen de producción ~40% más liviana

---

## Funcionalidades Principales

- ✅ Gestión de empresas, clientes y participantes (multi-tenant)
- ✅ Registro y seguimiento de cursos SENCE
- ✅ Control de inscripciones y asistencia
- ✅ Generación de reportes y diplomas en PDF
- ✅ Facturación y remuneraciones
- ✅ Migración automática de sistema legacy sin downtime
- ✅ Notificaciones en tiempo real con WebSockets (Django Channels)
- ✅ Autenticación con RUT chileno (formato normalizado)

---

## Setup Local

```bash
# 1. Clonar el repo
git clone https://github.com/DustNach/sgc-syc-chile.git
cd sgc-syc-chile

# 2. Configurar variables de entorno
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 3. Levantar con Docker
docker-compose up --build

# Backend: http://localhost:8000
# Frontend: http://localhost:5173
```

---

## Seguridad (OWASP Top 10 Audit — 8.5/10)

| Control | Implementación |
|---|---|
| Autenticación | JWT con rotación automática |
| Autorización | RBAC: ADMIN · EMPRESA · PARTICIPANTE |
| Inyección | Django ORM + queries parametrizadas |
| XSS/CSRF | Django middleware + CORS configurado |
| Rate limiting | Throttling en endpoints críticos |
| HTTPS | SSL automático con Let's Encrypt via Traefik |
| Passwords | PBKDF2 hashing · migración desde sistema legacy |

---

## Autor

**Javier Loncón** — Full Stack Developer  
[jloncon.dev](https://jloncon.dev) · [LinkedIn](https://linkedin.com/in/javier-loncon-20bb2b175)
