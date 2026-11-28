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
-- Sprint 5: tanques de bodega
-- ---------------------------------------------------------------------
create table if not exists public.tanques (
  id                uuid primary key default gen_random_uuid(),
  bodega_id         uuid not null references public.perfiles (id) on delete cascade,
  codigo            text not null,
  variedad          text,
  capacidad_litros  numeric not null default 5000 check (capacidad_litros > 0),
  litros_actuales   numeric not null default 0 check (litros_actuales >= 0),
  estado            text default 'Vacío' check (
    estado in ('Vacío', 'Recibiendo', 'Fermentando', 'Reposo')
  ),
  created_at        timestamptz not null default now()
);

create unique index if not exists tanques_codigo_idx
  on public.tanques (bodega_id, codigo);

-- ---------------------------------------------------------------------
-- Sprint 5: columnas nuevas en recepciones y postulaciones
-- ---------------------------------------------------------------------
alter table public.recepciones
  add column if not exists tanque_id uuid references public.tanques (id) on delete set null;
alter table public.recepciones
  add column if not exists litros_estimados numeric default 0;

create index if not exists recepciones_tanque_id_idx
  on public.recepciones (tanque_id);

alter table public.postulaciones
  add column if not exists estado_turno text default 'Pendiente';
alter table public.postulaciones
  drop constraint if exists postulaciones_estado_turno_check;
alter table public.postulaciones
  add constraint postulaciones_estado_turno_check check (
    estado_turno in ('Pendiente', 'En espera', 'En báscula', 'Entregado', 'No se presentó')
  );
-- Los lotes recibidos antes de este cambio ya están entregados
update public.postulaciones
   set estado_turno = 'Entregado'
 where estado = 'entregado' and estado_turno is distinct from 'Entregado';

-- ---------------------------------------------------------------------
-- Sprint 5: movimientos entre tanques
-- ---------------------------------------------------------------------
create table if not exists public.movimientos_tanque (
  id                 uuid primary key default gen_random_uuid(),
  bodega_id          uuid not null references public.perfiles (id) on delete cascade,
  codigo_mov         text not null,
  tipo               text not null check (
    tipo in ('Entrada', 'Trasiego', 'Mezcla', 'División', 'Merma', 'Destilación', 'Embotellado')
  ),
  tanque_origen_id   uuid references public.tanques (id) on delete set null,
  tanque_destino_id  uuid references public.tanques (id) on delete set null,
  recepcion_id       uuid references public.recepciones (id) on delete set null,
  cantidad_litros    numeric not null check (cantidad_litros >= 0),
  merma_litros       numeric default 0 check (merma_litros >= 0),
  lote_final_codigo  text,
  responsable        text default 'Enólogo',
  observaciones      text,
  created_at         timestamptz not null default now()
);

create index if not exists movimientos_bodega_id_idx
  on public.movimientos_tanque (bodega_id, created_at);
create unique index if not exists movimientos_codigo_idx
  on public.movimientos_tanque (codigo_mov);

create sequence if not exists public.movimientos_seq;

-- Cada movimiento valida y actualiza los volúmenes en la misma operación
create or replace function public.aplicar_movimiento()
returns trigger language plpgsql as $$
declare
  origen       public.tanques%rowtype;
  destino      public.tanques%rowtype;
  salida       numeric;
  numero       text;
  usa_origen   boolean := new.tipo <> 'Entrada';
  usa_destino  boolean := new.tipo in ('Entrada', 'Trasiego', 'Mezcla', 'División');
begin
  new.merma_litros := coalesce(new.merma_litros, 0);
  salida := new.cantidad_litros + new.merma_litros;
  if not usa_origen then new.tanque_origen_id := null; end if;
  if not usa_destino then new.tanque_destino_id := null; end if;

  -- Se bloquean los tanques implicados, siempre en el mismo orden
  perform 1 from public.tanques
    where id in (new.tanque_origen_id, new.tanque_destino_id)
    order by id for update;

  if usa_origen then
    select * into origen from public.tanques
      where id = new.tanque_origen_id and bodega_id = new.bodega_id;
    if not found then
      raise exception 'Elige el tanque de origen.';
    end if;
    if salida <= 0 then
      raise exception 'La cantidad del movimiento debe ser mayor a 0.';
    end if;
    if salida > origen.litros_actuales then
      raise exception 'El tanque % solo tiene % L.', origen.codigo, origen.litros_actuales;
    end if;
  end if;

  if usa_destino then
    select * into destino from public.tanques
      where id = new.tanque_destino_id and bodega_id = new.bodega_id;
    if not found then
      raise exception 'Elige el tanque de destino.';
    end if;
    if new.tanque_destino_id = new.tanque_origen_id then
      raise exception 'El destino debe ser distinto del origen.';
    end if;
    if destino.litros_actuales + new.cantidad_litros > destino.capacidad_litros then
      raise exception 'El tanque % no tiene espacio: quedan % L libres.',
        destino.codigo, destino.capacidad_litros - destino.litros_actuales;
    end if;
  end if;

  if new.tipo = 'Embotellado' then
    if coalesce(trim(new.lote_final_codigo), '') = '' then
      raise exception 'Escribe el código del lote embotellado.';
    end if;
  else
    new.lote_final_codigo := null;
  end if;

  if usa_origen then
    update public.tanques
       set litros_actuales = litros_actuales - salida,
           estado = case when litros_actuales - salida <= 0 then 'Vacío' else estado end
     where id = origen.id;
  end if;

  if usa_destino then
    update public.tanques
       set litros_actuales = litros_actuales + new.cantidad_litros,
           estado = case
             when new.tipo = 'Entrada' then 'Recibiendo'
             when estado = 'Vacío' then 'Reposo'
             else estado
           end
     where id = destino.id;
  end if;

  numero := nextval('public.movimientos_seq')::text;
  new.codigo_mov := 'MOV-' || lpad(numero, greatest(4, length(numero)), '0');
  return new;
end;
$$;

drop trigger if exists movimientos_aplicar on public.movimientos_tanque;
create trigger movimientos_aplicar
  before insert on public.movimientos_tanque
  for each row execute function public.aplicar_movimiento();

-- Sustituye a la versión anterior: además marca el turno como entregado y
-- calcula los litros estimados (32 L por quintal)
create or replace function public.preparar_recepcion()
returns trigger language plpgsql as $$
declare
  lote    public.postulaciones%rowtype;
  tanque  public.tanques%rowtype;
  numero  text;
begin
  update public.postulaciones
     set estado = 'entregado', estado_turno = 'Entregado'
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

  -- La uva rechazada no entra a ningún tanque
  if new.estado_sanitario = 'Rechazado' then
    new.tanque_id := null;
    new.tanque_destino := null;
    new.litros_estimados := 0;
  else
    new.litros_estimados := round(new.quintales_netos * 32);
    if new.tanque_id is not null then
      select * into tanque from public.tanques
        where id = new.tanque_id and bodega_id = new.bodega_id;
      if not found then
        raise exception 'El tanque elegido no es de esta bodega.';
      end if;
      new.tanque_destino := trim(tanque.codigo || ' ' || coalesce(tanque.variedad, ''));
    end if;
  end if;

  numero := nextval('public.papeletas_seq')::text;
  new.codigo_papeleta := 'REC-'
    || to_char(now() at time zone 'America/La_Paz', 'YYYY') || '-'
    || lpad(numero, greatest(4, length(numero)), '0');
  return new;
end;
$$;

-- La entrada al tanque se registra junto con la papeleta. Si el tanque no tiene
-- espacio, no se guarda nada.
create or replace function public.llevar_a_tanque()
returns trigger language plpgsql as $$
begin
  if new.tanque_id is not null and new.litros_estimados > 0 then
    insert into public.movimientos_tanque
      (bodega_id, tipo, tanque_destino_id, recepcion_id, cantidad_litros)
    values
      (new.bodega_id, 'Entrada', new.tanque_id, new.id, new.litros_estimados);
  end if;
  return null;
end;
$$;

drop trigger if exists recepciones_a_tanque on public.recepciones;
create trigger recepciones_a_tanque
  after insert on public.recepciones
  for each row execute function public.llevar_a_tanque();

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
  public.recepciones,
  public.tanques,
  public.movimientos_tanque
  from anon;
grant select, insert, update, delete on
  public.perfiles,
  public.terrenos,
  public.parcelas,
  public.bitacora_actividades,
  public.tareas_recordatorios,
  public.convocatorias,
  public.postulaciones,
  public.recepciones,
  public.tanques,
  public.movimientos_tanque
  to authenticated;
revoke all on sequence public.fichas_seq, public.papeletas_seq, public.movimientos_seq from anon;
grant usage on sequence public.fichas_seq, public.papeletas_seq, public.movimientos_seq to authenticated;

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
ALTER TABLE public.tanques DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimientos_tanque DISABLE ROW LEVEL SECURITY;
