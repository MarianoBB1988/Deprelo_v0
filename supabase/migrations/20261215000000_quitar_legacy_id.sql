-- Los datos de MySQL no se migraron: la columna para mapear ids viejos no hace falta
alter table public.perfiles drop column if exists legacy_id;
