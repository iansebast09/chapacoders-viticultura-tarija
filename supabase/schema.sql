-- =====================================================================
-- Chapacoders · Viticultura Tarija
-- Esquema único del proyecto. Idempotente: se puede re-ejecutar completo
-- en el SQL Editor de Supabase sin borrar datos existentes.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Sprint 1: perfiles (rol de cada usuario autenticado)
-- ---------------------------------------------------------------------
create table if not exists public.perfiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  nombre        text not null,
  rol           text not null check (rol in ('productor', 'bodega')),
  organizacion  text not null,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Sprint 1: parcelas (oferta de cada productor)
-- ---------------------------------------------------------------------
create table if not exists public.parcelas (
  id                      uuid primary key default gen_random_uuid(),
  productor_id            uuid not null references public.perfiles (id) on delete cascade,
  nombre                  text not null,
  variedad                text not null check (
    variedad in (
      'Moscatel de Alejandría',
      'Tannat',
      'Cabernet Sauvignon',
      'Syrah',
      'Otra'
    )
  ),
  hectareas               numeric not null check (hectareas > 0),
  produccion_estimada_kg  numeric not null check (produccion_estimada_kg >= 0),
  lat                     double precision not null check (lat between -90 and 90),
  lng                     double precision not null check (lng between -180 and 180),
  created_at              timestamptz not null default now()
);

create index if not exists parcelas_productor_id_idx
  on public.parcelas (productor_id);

-- ---------------------------------------------------------------------
-- Seguridad del MVP: RLS desactivado
-- ---------------------------------------------------------------------
alter table public.perfiles disable row level security;
alter table public.parcelas disable row level security;

-- Sin RLS, los GRANT son la única barrera: solo usuarios con sesión
-- pueden leer o escribir. La clave pública sin sesión (anon) no accede.
revoke all on public.perfiles, public.parcelas from anon;
grant select, insert, update, delete
  on public.perfiles, public.parcelas to authenticated;

-- Refresca la caché de la API para que las tablas aparezcan de inmediato.
notify pgrst, 'reload schema';
