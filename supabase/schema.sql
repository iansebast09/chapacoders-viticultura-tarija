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
-- Sprint 2: trazabilidad del viñedo en cada parcela
-- ---------------------------------------------------------------------
alter table public.parcelas
  add column if not exists fecha_plantacion date;
alter table public.parcelas
  add column if not exists tipo_vinedo text default 'viejo';
alter table public.parcelas
  add column if not exists sistema_conduccion text default 'Espaldera';
alter table public.parcelas
  add column if not exists etapa_actual text default 'Brotación';

-- Las restricciones se recrean para que re-ejecutar el archivo las actualice
alter table public.parcelas drop constraint if exists parcelas_tipo_vinedo_check;
alter table public.parcelas add constraint parcelas_tipo_vinedo_check
  check (tipo_vinedo in ('nuevo', 'viejo'));

alter table public.parcelas drop constraint if exists parcelas_sistema_conduccion_check;
alter table public.parcelas add constraint parcelas_sistema_conduccion_check
  check (sistema_conduccion in ('Parral', 'Espaldera'));

-- Se añaden las variedades Malbec y Marselan
alter table public.parcelas drop constraint if exists parcelas_variedad_check;
alter table public.parcelas add constraint parcelas_variedad_check
  check (
    variedad in (
      'Moscatel de Alejandría',
      'Malbec',
      'Cabernet Sauvignon',
      'Tannat',
      'Syrah',
      'Marselan',
      'Otra'
    )
  );

-- ---------------------------------------------------------------------
-- Sprint 2: bitácora productiva (PRIVADA del productor)
-- ---------------------------------------------------------------------
create table if not exists public.bitacora_actividades (
  id             uuid primary key default gen_random_uuid(),
  productor_id   uuid not null references public.perfiles (id) on delete cascade,
  -- NULL = la actividad aplica a todo el viñedo
  parcela_id     uuid references public.parcelas (id) on delete cascade,
  categoria      text not null check (
    categoria in ('fumigacion', 'riego', 'fertilizacion', 'poda', 'clima', 'cosecha')
  ),
  fecha          date not null default current_date,
  detalles       jsonb not null default '{}'::jsonb,
  observaciones  text,
  created_at     timestamptz not null default now()
);

create index if not exists bitacora_productor_fecha_idx
  on public.bitacora_actividades (productor_id, fecha desc);
create index if not exists bitacora_parcela_id_idx
  on public.bitacora_actividades (parcela_id);

-- ---------------------------------------------------------------------
-- Sprint 2: tareas, recordatorios y alertas
-- ---------------------------------------------------------------------
create table if not exists public.tareas_recordatorios (
  id            uuid primary key default gen_random_uuid(),
  productor_id  uuid not null references public.perfiles (id) on delete cascade,
  parcela_id    uuid references public.parcelas (id) on delete cascade,
  titulo        text not null,
  descripcion   text,
  tipo          text default 'tarea' check (tipo in ('carencia', 'tarea', 'alerta')),
  fecha_limite  date,
  completada    boolean default false,
  created_at    timestamptz not null default now()
);

create index if not exists tareas_productor_id_idx
  on public.tareas_recordatorios (productor_id);
create index if not exists tareas_parcela_id_idx
  on public.tareas_recordatorios (parcela_id);

-- ---------------------------------------------------------------------
-- Sprint 3: convocatorias de compra de las bodegas
-- ---------------------------------------------------------------------
create table if not exists public.convocatorias (
  id                     uuid primary key default gen_random_uuid(),
  bodega_id              uuid not null references public.perfiles (id) on delete cascade,
  titulo                 text not null,
  variedad               text not null,
  cantidad_requerida_qq  numeric not null check (cantidad_requerida_qq > 0),
  brix_minimo            numeric default 20,
  fecha_limite           date,
  estado                 text default 'abierta' check (estado in ('abierta', 'cerrada')),
  created_at             timestamptz not null default now()
);

create index if not exists convocatorias_bodega_id_idx
  on public.convocatorias (bodega_id);

-- ---------------------------------------------------------------------
-- Sprint 3: postulaciones de parcelas a una convocatoria
-- ---------------------------------------------------------------------
create table if not exists public.postulaciones (
  id                       uuid primary key default gen_random_uuid(),
  convocatoria_id          uuid not null references public.convocatorias (id) on delete cascade,
  productor_id             uuid not null references public.perfiles (id) on delete cascade,
  parcela_id               uuid not null references public.parcelas (id) on delete cascade,
  cantidad_ofrecida_qq     numeric not null check (cantidad_ofrecida_qq > 0),
  consentimiento_bitacora  boolean not null default false,
  estado                   text default 'postulado' check (
    estado in ('postulado', 'aceptado', 'rechazado', 'entregado')
  ),
  ficha_codigo             text,
  fecha_turno              date,
  hora_turno               text,
  nota_bodega              text,
  created_at               timestamptz not null default now()
);

create index if not exists postulaciones_convocatoria_id_idx
  on public.postulaciones (convocatoria_id);
create index if not exists postulaciones_productor_id_idx
  on public.postulaciones (productor_id);
-- Una parcela no puede postular dos veces a la misma convocatoria
create unique index if not exists postulaciones_activa_idx
  on public.postulaciones (convocatoria_id, parcela_id)
  where estado <> 'rechazado';
create unique index if not exists postulaciones_ficha_idx
  on public.postulaciones (ficha_codigo);

-- ---------------------------------------------------------------------
-- Sprint 3: recepción y pesaje en báscula
-- ---------------------------------------------------------------------
create table if not exists public.recepciones (
  id                uuid primary key default gen_random_uuid(),
  postulacion_id    uuid not null references public.postulaciones (id) on delete cascade,
  bodega_id         uuid not null references public.perfiles (id) on delete cascade,
  productor_id      uuid not null references public.perfiles (id) on delete cascade,
  parcela_id        uuid not null references public.parcelas (id) on delete cascade,
  codigo_papeleta   text not null,
  requisitos        jsonb default '{}'::jsonb,
  placa_vehiculo    text,
  peso_bruto_kg     numeric not null check (peso_bruto_kg > 0),
  peso_tara_kg      numeric not null check (peso_tara_kg >= 0),
  peso_neto_kg      numeric not null check (peso_neto_kg > 0),
  quintales_netos   numeric not null,
  brix_medido       numeric not null check (brix_medido between 0 and 40),
  estado_sanitario  text default 'Sano' check (
    estado_sanitario in ('Sano', 'Observado', 'Rechazado')
  ),
  tanque_destino    text,
  created_at        timestamptz not null default now()
);

create index if not exists recepciones_bodega_id_idx
  on public.recepciones (bodega_id);
create index if not exists recepciones_productor_id_idx
  on public.recepciones (productor_id);
-- Un lote se recibe una sola vez y cada papeleta tiene un código único
create unique index if not exists recepciones_postulacion_idx
  on public.recepciones (postulacion_id);
create unique index if not exists recepciones_codigo_idx
  on public.recepciones (codigo_papeleta);

-- Los códigos salen de secuencias: dos usuarios nunca obtienen el mismo
create sequence if not exists public.fichas_seq;
create sequence if not exists public.papeletas_seq;

-- Al aceptar una postulación se genera su ficha (F-0001)
create or replace function public.asignar_ficha()
returns trigger language plpgsql as $$
declare
  numero text;
begin
  if new.estado = 'aceptado' and new.ficha_codigo is null then
    numero := nextval('public.fichas_seq')::text;
    new.ficha_codigo := 'F-' || lpad(numero, greatest(4, length(numero)), '0');
  end if;
  return new;
end;
$$;

drop trigger if exists postulaciones_asignar_ficha on public.postulaciones;
create trigger postulaciones_asignar_ficha
  before insert or update on public.postulaciones
  for each row execute function public.asignar_ficha();

-- Al registrar el pesaje, en una sola operación: marca el lote como entregado,
-- calcula neto y quintales (46 kg) y emite el código REC-AAAA-0001.
create or replace function public.preparar_recepcion()
returns trigger language plpgsql as $$
declare
  lote    public.postulaciones%rowtype;
  numero  text;
begin
  update public.postulaciones
     set estado = 'entregado'
   where id = new.postulacion_id and estado = 'aceptado'
  returning * into lote;

  if not found then
    raise exception 'Este lote ya no está pendiente de recepción.';
  end if;

  new.productor_id := lote.productor_id;
  new.parcela_id := lote.parcela_id;
  select bodega_id into new.bodega_id
    from public.convocatorias where id = lote.convocatoria_id;

  new.peso_neto_kg := new.peso_bruto_kg - new.peso_tara_kg;
  new.quintales_netos := round(new.peso_neto_kg / 46, 2);

  numero := nextval('public.papeletas_seq')::text;
  new.codigo_papeleta := 'REC-'
    || to_char(now() at time zone 'America/La_Paz', 'YYYY') || '-'
    || lpad(numero, greatest(4, length(numero)), '0');
  return new;
end;
$$;

drop trigger if exists recepciones_preparar on public.recepciones;
create trigger recepciones_preparar
  before insert on public.recepciones
  for each row execute function public.preparar_recepcion();

-- ---------------------------------------------------------------------
-- Seguridad del MVP
-- ---------------------------------------------------------------------
-- Sin RLS, los GRANT son la única barrera: solo usuarios con sesión pueden
-- leer o escribir. La clave pública sin sesión (anon) no accede.
-- ATENCIÓN: cualquier usuario con sesión puede leer o modificar datos de otros
-- llamando a la API (incluida la bitácora, con o sin consentimiento). La
-- privacidad real requiere activar RLS con políticas.
revoke all on
  public.perfiles,
  public.terrenos,
  public.parcelas,
  public.bitacora_actividades,
  public.tareas_recordatorios,
  public.convocatorias,
  public.postulaciones,
  public.recepciones
  from anon;
grant select, insert, update, delete on
  public.perfiles,
  public.terrenos,
  public.parcelas,
  public.bitacora_actividades,
  public.tareas_recordatorios,
  public.convocatorias,
  public.postulaciones,
  public.recepciones
  to authenticated;
revoke all on sequence public.fichas_seq, public.papeletas_seq from anon;
grant usage on sequence public.fichas_seq, public.papeletas_seq to authenticated;

-- Refresca la caché de la API para que los cambios aparezcan de inmediato.
notify pgrst, 'reload schema';

ALTER TABLE public.perfiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.terrenos DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.parcelas DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.bitacora_actividades DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tareas_recordatorios DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.convocatorias DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.postulaciones DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.recepciones DISABLE ROW LEVEL SECURITY;
