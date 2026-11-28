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
-- Jerarquía territorial: terrenos (cada productor puede tener varios)
-- ---------------------------------------------------------------------
create table if not exists public.terrenos (
  id                 uuid primary key default gen_random_uuid(),
  productor_id       uuid not null references public.perfiles (id) on delete cascade,
  nombre             text not null,
  zona               text,
  poligono           jsonb not null,           -- [[lat, lng], ...]
  hectareas_totales  numeric not null,
  centro_lat         double precision,
  centro_lng         double precision,
  created_at         timestamptz not null default now()
);

create index if not exists terrenos_productor_id_idx
  on public.terrenos (productor_id);

-- Cada parcela es una porción de un terreno. Las columnas admiten NULL para
-- conservar las parcelas registradas antes de este cambio (solo un punto).
alter table public.parcelas
  add column if not exists terreno_id uuid references public.terrenos (id) on delete cascade;
alter table public.parcelas
  add column if not exists poligono jsonb;     -- [[lat, lng], ...]
alter table public.parcelas
  add column if not exists color text default '#722F37';

create index if not exists parcelas_terreno_id_idx
  on public.parcelas (terreno_id);

-- ---------------------------------------------------------------------
-- Seguridad del MVP: RLS desactivado
-- ---------------------------------------------------------------------
alter table public.perfiles disable row level security;
alter table public.terrenos disable row level security;
alter table public.parcelas disable row level security;

-- Sin RLS, los GRANT son la única barrera: solo usuarios con sesión
-- pueden leer o escribir. La clave pública sin sesión (anon) no accede.
revoke all on public.perfiles, public.terrenos, public.parcelas from anon;
grant select, insert, update, delete
  on public.perfiles, public.terrenos, public.parcelas to authenticated;

-- Refresca la caché de la API para que los cambios aparezcan de inmediato.
notify pgrst, 'reload schema';
