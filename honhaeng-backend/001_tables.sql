-- 혼행 DB 표 만들기. Supabase의 SQL Editor에 이 파일 전체를 붙여 넣고 한 번 실행한다.
-- 근거: docs/261223_혼행_화면정보_약속표, docs/261223_혼행_정책모음

begin;

-- 1. 장소 -------------------------------------------------------------------
create table public.places (
  id                 text primary key,              -- 공사 번호. 직접 넣는 곳은 'direct-...'
  source             text not null default 'kto' check (source in ('kto', 'direct')),
  -- 자동 갱신이 채우는 칸
  region_code        text,
  signgu_code        text,
  type_id            text,
  name               text not null,
  address            text,
  lat                double precision,
  lng                double precision,
  photo_url          text,
  photo_license      text,                          -- Type1 출처표시, Type3 출처표시와 변경금지
  source_modified    date,
  source_visible     boolean not null default true,
  fetched_at         timestamptz not null default now(),
  -- 상세 정보(공사 자료의 글 그대로)
  hours_text         text,
  closed_text        text,
  parking_text       text,
  fee_text           text,
  menu_text          text,
  menus_text         text,
  takeout_text       text,
  detail_fetched_at  timestamptz,
  -- 운영자만 채우는 칸. 자동 갱신은 건드리지 않는다
  screen_category    text check (screen_category in ('유적','음식점','카페','산책','책방','소품','시장','간식')),
  hidden             boolean not null default false,
  check ((source = 'direct') = (id like 'direct-%'))
);
create index places_region on public.places (region_code, signgu_code, type_id);

create table public.opening_hours (
  place_id  text not null references public.places on delete cascade,
  weekday   smallint not null check (weekday between 0 and 6),   -- 0이 일요일
  opens     smallint not null check (opens between 0 and 1440),  -- 자정부터 몇 분
  closes    smallint not null check (closes between 0 and 2880),
  primary key (place_id, weekday, opens),
  check (closes > opens)
);

create table public.closed_dates (
  place_id  text not null references public.places on delete cascade,
  day       date not null,
  note      text,
  primary key (place_id, day)
);

create table public.verified_facts (
  place_id    text not null references public.places on delete cascade,
  item        text not null check (item in ('one_person','solo_seat','quiet_time','after_dark','hook','intro','menu','note')),
  value       text not null,
  checked_on  date not null,
  method      text not null check (method in ('phone','visit','official')),
  source_note text,
  primary key (place_id, item)
);

-- 2. 운영자가 편성하는 것 -----------------------------------------------------
create table public.collections (                   -- 코스, 추천 하루, 홈 묶음
  id        text primary key,
  kind      text not null check (kind in ('course','today','bundle')),
  title     text not null,
  intro     text,
  position  int not null default 0,
  hidden    boolean not null default false
);

create table public.collection_places (
  collection_id text not null references public.collections on delete cascade,
  position      smallint not null,
  place_id      text not null references public.places,
  start_min     smallint,
  tip           text,
  primary key (collection_id, position)
);

create table public.banners (
  id           text primary key,
  title        text not null,
  body         text,
  button_label text,
  link         text,
  position     int not null default 0,
  hidden       boolean not null default false
);

create table public.support_guides (                -- 열차 할인 같은 안내
  id         text primary key,
  title      text not null,
  body       jsonb not null,
  checked_on date not null,
  hidden     boolean not null default false
);

create table public.sync_log (
  id      bigint generated always as identity primary key,
  ran_at  timestamptz not null default now(),
  changed int not null default 0,
  ok      boolean not null,
  note    text
);

-- 3. 이용자 기록 --------------------------------------------------------------
create table public.profiles (
  id               uuid primary key references auth.users on delete cascade,
  display_name     text not null check (char_length(display_name) between 1 and 20),
  age_confirmed_at timestamptz,                     -- 만 14세 이상 확인
  seen_guide       boolean not null default false
);

create table public.saved_places (
  user_id    uuid not null default auth.uid() references public.profiles on delete cascade,
  place_id   text not null references public.places,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create table public.trips (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references public.profiles on delete cascade,
  name          text not null check (char_length(name) between 1 and 40),
  start_date    date,
  day_count     smallint not null default 1 check (day_count between 1 and 3),
  selected_plan text not null default 'A' check (selected_plan in ('A','B','C')),
  created_at    timestamptz not null default now()
);

create table public.plans (
  id      uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  slot    text not null check (slot in ('A','B','C')),     -- 여행마다 최대 3개
  unique (trip_id, slot)
);

create table public.plan_items (
  id                uuid primary key default gen_random_uuid(),
  plan_id           uuid not null references public.plans on delete cascade,
  day_no            smallint not null check (day_no between 1 and 3),
  start_min         smallint not null check (start_min between 0 and 1440),
  duration_min      smallint not null check (duration_min between 0 and 1440),
  kind              text not null check (kind in ('place','move','stay','memo')),
  place_id          text references public.places,
  custom_name       text,
  details           jsonb not null default '{}'::jsonb check (octet_length(details::text) <= 2000),   -- 이동 수단, 숙소, 예약 메모
  visited_at        timestamptz,
  original_place_id text references public.places,
  check (kind <> 'place' or place_id is not null or custom_name is not null)
);
create index plan_items_plan on public.plan_items (plan_id, day_no, start_min);

-- 후기의 선택 답은 화면에 있는 항목과 문구만 받는다. 화면 문구가 바뀌면 여기도 바꾼다
create function public.valid_answers(a jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(a) <> 'object' then false else not exists (
    select 1 from jsonb_each(a) as x(k, v)
    where not coalesce(case k
      when 'seat'   then v in ('"1인분이 됐어요"', '"혼자 앉을 자리가 있었어요"', '"혼자 앉기 어려웠어요"')
      when 'people' then v in ('"혼자 온 사람이 있었어요"', '"한적했어요"', '"붐벼서 눈치가 보였어요"')
      when 'way'    then v in ('"큰길로 돌아왔어요"', '"어두운 길이 있었어요"')
    end, false)) end
$$;
-- 새 항목의 자동 공개를 끈 프로젝트에서도 후기 저장이 되도록 직접 허용한다
grant execute on function public.valid_answers(jsonb) to authenticated, service_role;

create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid default auth.uid() references public.profiles on delete set null,  -- 탈퇴하면 비운다
  place_id      text references public.places,
  collection_id text references public.collections,
  plan_item_id  uuid references public.plan_items on delete set null,
  visit_month   date not null check (extract(day from visit_month) = 1),
  visit_part    text not null check (visit_part in ('early','mid','late')),
  answers       jsonb not null default '{}'::jsonb check (public.valid_answers(answers)),
  body          text check (char_length(body) <= 300),
  hidden        boolean not null default false,
  hidden_at     timestamptz,
  created_at    timestamptz not null default now(),
  check (num_nonnulls(place_id, collection_id) = 1),
  check (answers <> '{}'::jsonb or coalesce(btrim(body), '') <> ''),
  unique (user_id, place_id, visit_month, visit_part),
  unique (user_id, collection_id, visit_month, visit_part)
);
create index reviews_place on public.reviews (place_id) where not hidden;

create table public.review_blocks (                 -- 숨겨진 후기를 지웠을 때, 같은 곳 같은 때 다시 쓰지 못하게 남긴다
  user_id       uuid not null references public.profiles on delete cascade,
  place_id      text,
  collection_id text,
  visit_month   date not null,
  visit_part    text not null
);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  review_id   uuid references public.reviews on delete set null,     -- 후기가 지워져도 신고 기록은 남는다
  reporter_id uuid default auth.uid() references public.profiles on delete set null,
  reason      text not null check (reason in ('personal','defamation','ad','wrong','other')),
  detail      text check (char_length(detail) <= 300),
  status      text not null default 'new' check (status in ('new','hidden','kept')),
  created_at  timestamptz not null default now()
);

-- 4. 접근 제한 ----------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['places','opening_hours','closed_dates','verified_facts','collections',
    'collection_places','banners','support_guides','sync_log','profiles','saved_places','trips',
    'plans','plan_items','reviews','review_blocks','reports']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon, authenticated', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;
end $$;

-- 모두 읽기
grant select on public.places, public.opening_hours, public.closed_dates,
  public.collections, public.collection_places, public.banners, public.support_guides
  to anon, authenticated;
-- 확인한 정보의 source_note는 운영자 메모라 내보내지 않는다
grant select (place_id, item, value, checked_on, method) on public.verified_facts to anon, authenticated;
create policy read_all on public.places         for select using (not hidden and source_visible);
-- 아래 안쪽 조회에도 장소와 코스의 읽기 규칙이 적용되어, 숨긴 것의 하위 줄은 함께 가려진다
create policy read_all on public.opening_hours for select
  using (exists (select 1 from public.places p where p.id = opening_hours.place_id));
create policy read_all on public.closed_dates for select
  using (exists (select 1 from public.places p where p.id = closed_dates.place_id));
create policy read_all on public.verified_facts for select
  using (exists (select 1 from public.places p where p.id = verified_facts.place_id));
create policy read_all on public.collections    for select using (not hidden);
create policy read_all on public.collection_places for select
  using (exists (select 1 from public.collections c where c.id = collection_places.collection_id)
     and exists (select 1 from public.places p where p.id = collection_places.place_id));
create policy read_all on public.banners        for select using (not hidden);
create policy read_all on public.support_guides for select using (not hidden);

-- 본인 것만
grant select on public.profiles to authenticated;
grant update (display_name, age_confirmed_at, seen_guide) on public.profiles to authenticated;
create policy own_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy own_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, insert, delete on public.saved_places to authenticated;
create policy own on public.saved_places for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.trips, public.plans, public.plan_items to authenticated;
create policy own on public.trips for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy own on public.plans for all to authenticated
  using (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())))
  with check (exists (select 1 from public.trips t where t.id = trip_id and t.user_id = (select auth.uid())));
create policy own on public.plan_items for all to authenticated
  using (exists (select 1 from public.plans p join public.trips t on t.id = p.trip_id
                 where p.id = plan_id and t.user_id = (select auth.uid())))
  with check (exists (select 1 from public.plans p join public.trips t on t.id = p.trip_id
                      where p.id = plan_id and t.user_id = (select auth.uid())));

-- 후기: 표는 본인 것만. 숨김 칸은 운영자만 바꾼다. 남의 후기는 아래 public_reviews로 읽는다
grant select, delete on public.reviews to authenticated;
grant insert (place_id, collection_id, plan_item_id, visit_month, visit_part, answers, body) on public.reviews to authenticated;
grant update (visit_month, visit_part, answers, body) on public.reviews to authenticated;
create policy own_read on public.reviews for select to authenticated using (user_id = (select auth.uid()));
create policy own_insert on public.reviews for insert to authenticated with check (user_id = (select auth.uid()));
-- 숨겨진 후기는 고칠 수 없다. 지우는 것은 된다
create policy own_update on public.reviews for update to authenticated
  using (user_id = (select auth.uid()) and not hidden) with check (user_id = (select auth.uid()));
create policy own_delete on public.reviews for delete to authenticated using (user_id = (select auth.uid()));

create function public.guard_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- 같은 사람의 지우기와 다시 쓰기가 동시에 들어와도 한 번에 하나씩 처리한다
  if tg_op = 'DELETE' then
    perform pg_advisory_xact_lock(hashtextextended(old.user_id::text, 0));
  else
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  end if;
  if tg_op = 'DELETE' then
    if old.hidden and exists (select 1 from public.profiles p where p.id = old.user_id) then
      insert into public.review_blocks values
        (old.user_id, old.place_id, old.collection_id, old.visit_month, old.visit_part);
    end if;
    return old;
  end if;
  if exists (select 1 from public.review_blocks b where b.user_id = new.user_id
             and b.place_id is not distinct from new.place_id
             and b.collection_id is not distinct from new.collection_id
             and b.visit_month = new.visit_month and b.visit_part = new.visit_part) then
    raise exception 'review_blocked';
  end if;
  return new;
end $$;
revoke all on function public.guard_review() from public, anon, authenticated;
create trigger guard_review before insert or update or delete on public.reviews
  for each row execute function public.guard_review();

grant insert (review_id, reason, detail) on public.reports to authenticated;
create policy own_insert on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

-- 작성자 번호를 내보내지 않는 공개 후기. 일부러 표 주인의 권한으로 읽는다
create view public.public_reviews as
  select r.id, r.place_id, r.collection_id, r.visit_month, r.visit_part, r.answers, r.body, r.created_at,
         coalesce(p.display_name, '탈퇴한 사용자') as author
  from public.reviews r
  left join public.profiles p on p.id = r.user_id
  where not r.hidden
    -- 표 주인의 권한으로 읽으므로, 숨긴 장소와 코스의 후기는 여기서 직접 거른다
    and (r.place_id is null or exists (select 1 from public.places x
          where x.id = r.place_id and not x.hidden and x.source_visible))
    and (r.collection_id is null or exists (select 1 from public.collections c
          where c.id = r.collection_id and not c.hidden));
revoke all on public.public_reviews from anon, authenticated;
grant select on public.public_reviews to anon, authenticated, service_role;

-- 5. 가입과 탈퇴 --------------------------------------------------------------
-- 가입하면 임시 이름을 만든다. 구글 계정의 실명은 가져오지 않는다
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, '여행자' || substr(replace(new.id::text, '-', ''), 1, 4));
  return new;
end $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 탈퇴: 계정과 본인 기록을 지운다. 후기는 남고 작성자 연결만 끊어진다
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

commit;
