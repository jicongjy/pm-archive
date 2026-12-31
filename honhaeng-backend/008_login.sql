-- 로그인한 사람의 담은 곳과 여행을 저장하는 데 빠진 칸을 더한다.
-- Supabase의 SQL Editor에 이 파일 전체를 붙여 넣고 한 번 실행한다. 001과 002를 실행한 DB에만 쓴다.
-- 근거: docs/261231_혼행_로그인_기획안. 중간에 하나라도 실패하면 전부 되돌아간다. 이미 있는 기록은 지우지 않는다.

begin;

-- 1. 언제 어느 판의 약관에 동의했는지 ------------------------------------------
alter table public.profiles add column terms_agreed_at timestamptz;
alter table public.profiles add column terms_version text check (char_length(terms_version) <= 20);
grant update (terms_agreed_at, terms_version) on public.profiles to authenticated;

-- 2. 여행과 안에 딸린 값 ---------------------------------------------------------
-- 여행: 한 줄 글, 바탕이 된 코스, 오늘의 할 일. 안: 하루의 끝 시각
alter table public.trips add column extra jsonb not null default '{}'::jsonb check (octet_length(extra::text) <= 8000);
alter table public.trips add column saved_at timestamptz not null default clock_timestamp();
alter table public.plans add column extra jsonb not null default '{}'::jsonb check (octet_length(extra::text) <= 2000);
-- 메모와 숙소 이름을 한글로 길게 적어도 들어가게 넓힌다
alter table public.plan_items drop constraint if exists plan_items_details_check;
alter table public.plan_items add constraint plan_items_details_check check (octet_length(details::text) <= 8000);

-- 3. 여행 하나를 통째로 저장한다 --------------------------------------------------
-- 여행, 안, 일정을 한 번에 바꿔서 중간에 끊겨도 반만 저장되지 않는다.
-- 부른 사람의 권한으로 돌아 001, 002의 "본인 것만", "만 14세 확인 뒤" 규칙이 그대로 적용된다.
create function public.save_trip(t jsonb) returns timestamptz
language plpgsql security invoker set search_path = '' as $$
declare
  tid uuid := (t->>'id')::uuid;
  at  timestamptz;
  p   jsonb;
  pid uuid;
begin
  if octet_length(t::text) > 300000 then raise exception 'trip_too_big'; end if;

  insert into public.trips as x (id, name, start_date, day_count, selected_plan, extra, saved_at)
  values (tid, t->>'name', (t->>'date')::date, (t->>'days')::smallint, t->>'plan',
          coalesce(t->'extra', '{}'::jsonb), clock_timestamp())
  on conflict (id) do update set name = excluded.name, start_date = excluded.start_date,
    day_count = excluded.day_count, selected_plan = excluded.selected_plan,
    extra = excluded.extra, saved_at = excluded.saved_at
  returning x.saved_at into at;

  delete from public.plans where trip_id = tid;
  for p in select e from jsonb_array_elements(t->'plans') as j(e) loop
    insert into public.plans (trip_id, slot, extra)
    values (tid, p->>'slot', coalesce(p->'extra', '{}'::jsonb)) returning id into pid;

    -- 가려졌거나 없는 장소는 연결만 비우고 이름은 남긴다. 원래 번호는 details에 있다
    insert into public.plan_items (plan_id, day_no, start_min, duration_min, kind, place_id, custom_name, details)
    select pid, (i->>'day')::smallint, (i->>'start')::smallint, (i->>'len')::smallint, i->>'kind',
           (select l.id from public.places l where l.id = i->>'place'), i->>'name',
           coalesce(i->'details', '{}'::jsonb)
    from jsonb_array_elements(p->'items') as j(i);
  end loop;
  return at;
end $$;
revoke all on function public.save_trip(jsonb) from public, anon;
grant execute on function public.save_trip(jsonb) to authenticated;

commit;
