-- Índices de optimización para la base de datos SGC
-- Fecha: 2026-02-26
-- Autor: Sistema de optimización automática

-- ============================================
-- ÍNDICES EN version_curso
-- ============================================
-- Optimiza consultas por curso (FK)
CREATE INDEX IF NOT EXISTS idx_version_curso_curso 
ON version_curso(codigo_sence);

-- Optimiza consultas por rango de fechas
CREATE INDEX IF NOT EXISTS idx_version_curso_fechas 
ON version_curso(fecha_inicio, fecha_fin);

-- Optimiza consultas por fecha de inicio específica
CREATE INDEX IF NOT EXISTS idx_version_curso_fecha_inicio 
ON version_curso(fecha_inicio);

-- ============================================
-- ÍNDICES EN participante
-- ============================================
-- Optimiza búsquedas por RUT de participante
CREATE INDEX IF NOT EXISTS idx_participante_rut_usuario 
ON participante(rut_usuario);

-- ============================================
-- ÍNDICES EN inscripcion
-- ============================================
-- Optimiza consultas por código de curso
CREATE INDEX IF NOT EXISTS idx_inscripcion_codigo_curso 
ON inscripcion(codigo_curso);

-- Optimiza consultas por RUT de usuario
CREATE INDEX IF NOT EXISTS idx_inscripcion_rut_usuario 
ON inscripcion(rut_usuario);

-- ============================================
-- ÍNDICES EN registro
-- ============================================
-- Optimiza consultas por RUT de empresa
CREATE INDEX IF NOT EXISTS idx_registro_rut_empresa 
ON registro(rut_empresa);

-- ============================================
-- ÍNDICES EN categoria
-- ============================================
-- Optimiza búsquedas por nombre de categoría
CREATE INDEX IF NOT EXISTS idx_categoria_nombre 
ON categoria(nombre_categoria);

-- ============================================
-- ANÁLISIS DE RENDIMIENTO
-- ============================================
-- Para verificar el uso de índices, ejecutar:
-- EXPLAIN ANALYZE SELECT * FROM version_curso WHERE fecha_inicio >= '2026-01-01';
-- EXPLAIN ANALYZE SELECT * FROM inscripcion WHERE codigo_curso = 6278129;
