-- Finanzas Dani · base de datos
-- Pégalo entero en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar más de una vez sin romper nada.

-- Un documento por usuario con todos sus datos (cuentas, movimientos, inversiones...).
create table if not exists public.finanzas (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb       not null,
  rev        bigint      not null default 0,
  updated_at timestamptz not null default now()
);

-- Seguridad: cada usuario solo puede ver y cambiar SU fila. Nadie más, tampoco sin sesión.
alter table public.finanzas enable row level security;
revoke all on public.finanzas from anon;
grant select, insert, update, delete on public.finanzas to authenticated;

drop policy if exists "finanzas: leer lo propio" on public.finanzas;
drop policy if exists "finanzas: crear lo propio" on public.finanzas;
drop policy if exists "finanzas: cambiar lo propio" on public.finanzas;
drop policy if exists "finanzas: borrar lo propio" on public.finanzas;

create policy "finanzas: leer lo propio" on public.finanzas
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "finanzas: crear lo propio" on public.finanzas
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "finanzas: cambiar lo propio" on public.finanzas
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "finanzas: borrar lo propio" on public.finanzas
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Protección entre dispositivos: no deja guardar una versión más antigua encima de una más nueva.
create or replace function public.finanzas_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.rev < old.rev then
    raise exception 'stale: hay una versión más reciente' using errcode = 'P0001';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists finanzas_guard on public.finanzas;
create trigger finanzas_guard
  before update on public.finanzas
  for each row execute function public.finanzas_guard();
