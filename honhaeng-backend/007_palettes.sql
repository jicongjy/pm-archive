-- 혼행: 썸네일 색 조합. 006 다음에 한 번만 실행한다.
-- position이 가장 작은 조합이 기본이다. 썸네일 값이 없는 코스는 기본 색으로 그린다.
begin;

create table public.thumbnail_palettes (
  id         text primary key,
  name       text not null check (char_length(btrim(name)) between 1 and 30),
  background text not null check (background ~ '^#[0-9a-fA-F]{6}$'),
  accent     text not null check (accent ~ '^#[0-9a-fA-F]{6}$'),
  position   int not null
);
alter table public.thumbnail_palettes enable row level security;
revoke all on table public.thumbnail_palettes from anon, authenticated;
grant select on table public.thumbnail_palettes to anon, authenticated;
grant all on table public.thumbnail_palettes to service_role;
create policy read_all on public.thumbnail_palettes for select to anon, authenticated using (true);

insert into public.thumbnail_palettes values
  ('gongju', '연두와 갈색', '#a14d29', '#bdfd94', 0),
  ('sky-red', '하늘과 빨강', '#e22028', '#9bccd0', 1),
  ('orange-mint', '주황과 민트', '#b2d9b9', '#ff6a3d', 2),
  ('pink-gray', '분홍과 회색', '#788388', '#ff6e85', 3);

-- p: {"id"(없으면 새로),"name","background","accent"}. p_apply: 옛 색을 쓰던 코스도 새 색으로 바꾼다
create function public.save_palette(p jsonb, p_apply boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare pid text := coalesce(nullif(p->>'id', ''), 'p-' || gen_random_uuid()); old public.thumbnail_palettes; n int := 0;
begin
  perform public.require_admin();
  if char_length(btrim(coalesce(p->>'name', ''))) not between 1 and 30
     or coalesce(p->>'background', '') !~ '^#[0-9a-fA-F]{6}$' or coalesce(p->>'accent', '') !~ '^#[0-9a-fA-F]{6}$' then
    raise exception 'bad_palette';
  end if;
  select * into old from public.thumbnail_palettes t where t.id = pid for update;
  if not found then
    if nullif(p->>'id', '') is not null then raise exception 'not_found'; end if;
    insert into public.thumbnail_palettes
    select pid, btrim(p->>'name'), p->>'background', p->>'accent', coalesce(max(position), -1) + 1 from public.thumbnail_palettes;
  else
    update public.thumbnail_palettes set name = btrim(p->>'name'), background = p->>'background', accent = p->>'accent' where id = pid;
    if p_apply then
      update public.collections set thumb = thumb || jsonb_build_object('background', p->>'background', 'accent', p->>'accent')
        where thumb->>'background' = old.background and thumb->>'accent' = old.accent;
      get diagnostics n = row_count;
    end if;
  end if;
  perform public.log_admin('palette_save', pid, to_jsonb(old), p || jsonb_build_object('applied', n));
  return pid;
end $$;

create function public.set_default_palette(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.thumbnail_palettes set position = (select min(position) - 1 from public.thumbnail_palettes) where id = p_id;
  if not found then raise exception 'not_found'; end if;
  perform public.log_admin('palette_default', p_id, null, null);
end $$;

create function public.delete_palette(p_id text) returns void
language plpgsql security definer set search_path = '' as $$
declare old public.thumbnail_palettes;
begin
  perform public.require_admin();
  lock table public.thumbnail_palettes in exclusive mode;  -- 마지막 하나가 동시에 지워지지 않게
  if (select count(*) from public.thumbnail_palettes) <= 1 then raise exception 'last_palette'; end if;
  delete from public.thumbnail_palettes where id = p_id returning * into old;
  if not found then raise exception 'not_found'; end if;
  perform public.log_admin('palette_delete', p_id, to_jsonb(old), null);
end $$;

revoke all on function public.save_palette(jsonb, boolean), public.set_default_palette(text), public.delete_palette(text)
  from public, anon, authenticated;
grant execute on function public.save_palette(jsonb, boolean), public.set_default_palette(text), public.delete_palette(text)
  to authenticated, service_role;

commit;
