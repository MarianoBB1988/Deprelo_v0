-- ============================================
-- Unicidad por usuario (multi-tenant)
-- En schema.sql, categorias.nombre y clientes.rut son UNIQUE en toda la base,
-- así que dos usuarios distintos no pueden tener una categoría con el mismo nombre
-- ni un cliente con el mismo RUT. Esta migración pasa esas restricciones a
-- (usuario_id, nombre) y (usuario_id, rut).
--
-- Antes de correrla, verificar el nombre real de los índices con:
--   SHOW INDEX FROM categorias;  SHOW INDEX FROM clientes;
-- ============================================

USE deprelo_v0;

ALTER TABLE categorias
  DROP INDEX nombre,
  ADD UNIQUE KEY uq_categorias_usuario_nombre (usuario_id, nombre);

ALTER TABLE clientes
  DROP INDEX rut,
  ADD UNIQUE KEY uq_clientes_usuario_rut (usuario_id, rut);
