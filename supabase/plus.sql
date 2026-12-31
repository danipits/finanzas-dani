-- Finanzas Dani · funciones opcionales: foto del tique, eliminar cuenta y avisos
-- Ejecútalo DESPUÉS de schema.sql, en Supabase → SQL Editor → New query → Run.
-- Se puede ejecutar más de una vez. Después pon «nube2: true» en config.js.

-- 1) Fotos de tiques: almacén PRIVADO. Cada usuario solo entra en su carpeta (su id).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tiques', 'tiques', false, 1048576, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "tiques: ver lo propio" on storage.objects;
drop policy if exists "tiques: subir lo propio" on storage.objects;
drop policy if exists "tiques: borrar lo propio" on storage.objects;
create policy "tiques: ver lo propio" on storage.objects for select to authenticated
  using (bucket_id = 'tiques' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "tiques: subir lo propio" on storage.objects for insert to authenticated
  with check (bucket_id = 'tiques' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "tiques: borrar lo propio" on storage.objects for delete to authenticated
  using (bucket_id = 'tiques' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 2) Eliminar la cuenta: cada uno solo puede borrar LA SUYA. Sus datos caen en cascada.
create or replace function public.eliminar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sin sesión';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.eliminar_mi_cuenta() from public, anon;
grant execute on function public.eliminar_mi_cuenta() to authenticated;

-- 3) Dispositivos que han activado los avisos.
create table if not exists public.avisos (
  endpoint text primary key,
  user_id  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sub      jsonb not null,
  ultimo   text not null default ''
);
create index if not exists avisos_user on public.avisos (user_id);
alter table public.avisos enable row level security;
revoke all on public.avisos from anon;
grant select, insert, update, delete on public.avisos to authenticated;
drop policy if exists "avisos: lo propio" on public.avisos;
create policy "avisos: lo propio" on public.avisos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
