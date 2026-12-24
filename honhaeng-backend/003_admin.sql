-- 혼행: 코스의 기간과 며칠째, 운영자 권한, 코스 저장 (2026-12-24)
-- 001, 002를 실행한 뒤 한 번만 실행한다. 전부 되거나 전부 안 된다.
-- 운영자는 표를 직접 고치지 않는다. 아래 함수로만 읽고 저장한다.
--   그래야 운영자가 이용자 화면을 볼 때 숨긴 코스가 섞이지 않고, 모든 저장이 기록에 남는다.
--
-- 운영자 등록(구글 로그인을 한 번 한 뒤, SQL 편집기에서 따로 실행):
--   insert into public.admins (user_id) select id from auth.users where email = '(내 구글 이메일)';
begin;

-- 1. 코스의 기간과 며칠째 ------------------------------------------------------
alter table public.collections add column days smallint check (days between 1 and 3);   -- 1 당일, 2, 3
alter table public.collections add column updated_at timestamptz not null default now();
alter table public.collection_places add column day smallint not null default 1 check (day between 1 and 3);

-- 2. 운영자와 처리 기록 --------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create table public.admin_log (                  -- 1년 이상 보관한다. 지우는 작업을 만들지 않는다
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  user_id uuid not null,                         -- 탈퇴해도 남게 연결을 걸지 않는다
  action  text not null,
  target  text not null,
  before  jsonb,
  after   jsonb
);
alter table public.admins    enable row level security;
alter table public.admin_log enable row level security;
revoke all on table public.admins, public.admin_log from anon, authenticated;
grant all on table public.admins, public.admin_log to service_role;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
$$;

create function public.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
end $$;

-- 3. 읽기 ----------------------------------------------------------------------
-- 코스 하나의 지금 내용. 기록과 목록이 같이 쓴다
create function public.course_json(cid text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', c.id, 'title', c.title, 'intro', c.intro, 'region_code', c.region_code, 'days', c.days,
    'position', c.position, 'hidden', c.hidden, 'updated_at', c.updated_at,
    'places', coalesce((select jsonb_agg(jsonb_build_object(
          'place_id', cp.place_id, 'day', cp.day, 'start_min', cp.start_min, 'tip', cp.tip,
          'name', p.name, 'lat', p.lat, 'lng', p.lng, 'blocked', p.hidden or not p.source_visible)
        order by cp.position)
      from public.collection_places cp join public.places p on p.id = cp.place_id
      where cp.collection_id = c.id), '[]'::jsonb))
  from public.collections c where c.id = cid
$$;

create function public.admin_courses() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query select public.course_json(c.id) from public.collections c
    where c.kind = 'course' order by c.region_code, c.position, c.title;
end $$;

create function public.admin_places(p_region text, p_query text default '') returns setof public.places
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query select * from public.places p
    where p.region_code = p_region
      and position(lower(coalesce(p_query, '')) in lower(p.name)) > 0
    order by p.name limit 100;
end $$;

-- 4. 저장 ----------------------------------------------------------------------
-- p_places: [{"place_id":"...","day":1,"start_min":600,"tip":"..."}] 화면에 보이는 순서대로
-- p_expected: 불러왔을 때의 updated_at. 그사이 바뀌었으면 저장하지 않는다
create function public.save_course(
  p_id text, p_title text, p_intro text, p_region text, p_days int, p_places jsonb,
  p_expected timestamptz default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cid text := coalesce(p_id, 'c-' || gen_random_uuid());
  old jsonb;
  cur public.collections;
begin
  perform public.require_admin();
  if char_length(btrim(coalesce(p_title, ''))) = 0 then raise exception 'title_required'; end if;
  if p_days is null or p_days not between 1 and 3 then raise exception 'bad_day'; end if;
  if jsonb_typeof(p_places) is distinct from 'array' or jsonb_array_length(p_places) < 2 then
    raise exception 'too_few_places';
  end if;
  if exists (select 1 from jsonb_array_elements(p_places) e
             where coalesce((e->>'day')::int, 0) not between 1 and p_days) then
    raise exception 'bad_day';
  end if;
  if exists (select 1 from jsonb_array_elements(p_places) e
             group by e->>'day', e->>'place_id' having count(*) > 1) then
    raise exception 'duplicate_in_day';
  end if;

  if p_id is null then
    insert into public.collections (id, kind, title, intro, region_code, days, hidden)
    values (cid, 'course', btrim(p_title), p_intro, p_region, p_days, true);
  else
    select * into cur from public.collections c where c.id = cid and c.kind = 'course' for update;
    if not found then raise exception 'not_found'; end if;
    if cur.updated_at is distinct from p_expected then raise exception 'changed'; end if;
    old := public.course_json(cid);
    update public.collections set title = btrim(p_title), intro = p_intro, region_code = p_region,
      days = p_days, updated_at = clock_timestamp() where id = cid;
    delete from public.collection_places where collection_id = cid;
  end if;

  -- 날 순서대로, 같은 날 안에서는 보낸 순서대로 번호를 매긴다
  insert into public.collection_places (collection_id, position, place_id, day, start_min, tip)
  select cid, row_number() over (order by (e->>'day')::int, n), e->>'place_id', (e->>'day')::int,
         (e->>'start_min')::smallint, e->>'tip'
  from jsonb_array_elements(p_places) with ordinality as x(e, n);

  insert into public.admin_log (user_id, action, target, before, after)
  values (auth.uid(), case when p_id is null then 'course_new' else 'course_save' end, cid,
          old, public.course_json(cid));
  return public.course_json(cid);
end $$;

-- 화면에 보이기, 숨기기. 가려진 장소가 있으면 켜도 이용자에게는 안 보이고 blocked로 알려 준다
create function public.set_course_hidden(p_id text, p_hidden boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform public.require_admin();
  perform 1 from public.collections c where c.id = p_id and c.kind = 'course' for update;
  if not found then raise exception 'not_found'; end if;
  old := public.course_json(p_id);
  update public.collections set hidden = p_hidden, updated_at = clock_timestamp() where id = p_id;
  insert into public.admin_log (user_id, action, target, before, after)
  values (auth.uid(), case when p_hidden then 'course_hide' else 'course_show' end, p_id,
          old, public.course_json(p_id));
  return public.course_json(p_id);
end $$;

-- 5. 누가 부를 수 있나 ---------------------------------------------------------
revoke all on function public.is_admin(), public.require_admin(), public.course_json(text),
  public.admin_courses(), public.admin_places(text, text),
  public.save_course(text, text, text, text, int, jsonb, timestamptz),
  public.set_course_hidden(text, boolean) from public, anon, authenticated;
grant execute on function public.is_admin(), public.admin_courses(), public.admin_places(text, text),
  public.save_course(text, text, text, text, int, jsonb, timestamptz),
  public.set_course_hidden(text, boolean) to authenticated, service_role;

commit;
