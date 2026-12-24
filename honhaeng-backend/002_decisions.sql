-- 2026-12-24에 정한 화면 연결 결정을 DB에 반영한다.
-- Supabase의 SQL Editor에 이 파일 전체를 붙여 넣고 한 번 실행한다. 001_tables.sql을 실행한 DB에만 쓴다.
-- 근거: docs/261224_혼행_화면연결_안내서의 "결정 결과". 번호는 그 표의 번호다.
-- 중간에 하나라도 실패하면 전부 되돌아간다.

begin;

-- 후기의 '언제' 칸을 바꾸므로, 쓴 후기가 있으면 멈춘다
do $$
begin
  if exists (select 1 from public.reviews) or exists (select 1 from public.review_blocks) then
    raise exception '후기가 이미 있어 멈춥니다. 옮기는 방법을 먼저 정해야 합니다';
  end if;
end $$;

drop view public.public_reviews;

-- 1, 5. 빠른 후기는 여러 개를 저장한다. 영업시간이 안내와 같았는지도 받는다 --------
-- 답은 글 하나 또는 글 목록. 서로 반대인 답은 함께 받지 않는다
create or replace function public.valid_answers(a jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(a) <> 'object' then false else not exists (
    select 1
    from jsonb_each(a) as x(k, v)
    cross join lateral (select case when jsonb_typeof(x.v) = 'array' then x.v else jsonb_build_array(x.v) end as arr) as y
    where not coalesce(
      jsonb_array_length(y.arr) > 0
      and jsonb_array_length(y.arr) = (select count(distinct e) from jsonb_array_elements(y.arr) as t(e))
      and case x.k
        when 'seat' then y.arr <@ '["1인분이 됐어요","혼자 앉을 자리가 있었어요","혼자 앉기 어려웠어요"]'::jsonb
          and not y.arr @> '["혼자 앉을 자리가 있었어요","혼자 앉기 어려웠어요"]'::jsonb
        when 'people' then y.arr <@ '["혼자 온 사람이 있었어요","한적했어요","붐벼서 눈치가 보였어요"]'::jsonb
          and not y.arr @> '["한적했어요","붐벼서 눈치가 보였어요"]'::jsonb
        when 'way' then y.arr <@ '["큰길로 돌아왔어요","어두운 길이 있었어요"]'::jsonb
        when 'hours' then y.arr <@ '["영업시간이 안내와 같았어요","영업시간이 안내와 달랐어요"]'::jsonb
          and jsonb_array_length(y.arr) = 1
      end, false)) end
$$;

-- 2. 다녀온 때: 달은 꼭, 날짜는 고른 사람만. 초, 중순, 말은 없앤다 --------------
alter table public.reviews drop column visit_part;
alter table public.reviews add column visit_day date;
alter table public.reviews add constraint reviews_day_in_month check
  (visit_day is null or visit_month = make_date(extract(year from visit_day)::int, extract(month from visit_day)::int, 1));
-- 같은 곳, 같은 달(날짜를 골랐으면 같은 날)에는 한 번만
create unique index reviews_once_place on public.reviews (user_id, place_id, visit_month, visit_day)
  nulls not distinct where user_id is not null and place_id is not null;
create unique index reviews_once_collection on public.reviews (user_id, collection_id, visit_month, visit_day)
  nulls not distinct where user_id is not null and collection_id is not null;
grant insert (visit_day), update (visit_day) on public.reviews to authenticated;

alter table public.review_blocks drop column visit_part;
alter table public.review_blocks add column visit_day date;

create or replace function public.guard_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    perform pg_advisory_xact_lock(hashtextextended(old.user_id::text, 0));
  else
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  end if;
  if tg_op = 'DELETE' then
    if old.hidden and exists (select 1 from public.profiles p where p.id = old.user_id) then
      insert into public.review_blocks (user_id, place_id, collection_id, visit_month, visit_day)
      values (old.user_id, old.place_id, old.collection_id, old.visit_month, old.visit_day);
    end if;
    return old;
  end if;
  -- 가려진 장소에는 새 후기를 받지 않는다
  if tg_op = 'INSERT' and new.place_id is not null and not exists (
       select 1 from public.places p where p.id = new.place_id and not p.hidden and p.source_visible) then
    raise exception 'place_hidden';
  end if;
  -- 날짜를 빼거나 바꿔 막힌 후기를 다시 쓰지 못하게, 한쪽이 날짜 없음이면 같은 달 전체를 막는다
  if exists (select 1 from public.review_blocks b where b.user_id = new.user_id
             and b.place_id is not distinct from new.place_id
             and b.collection_id is not distinct from new.collection_id
             and b.visit_month = new.visit_month
             and (b.visit_day is null or new.visit_day is null or b.visit_day = new.visit_day)) then
    raise exception 'review_blocked';
  end if;
  return new;
end $$;

-- 10. 담은 곳과 일정에 장소 이름을 함께 적는다 ---------------------------------
alter table public.saved_places add column place_name text;

create function public.fill_saved_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select p.name into new.place_name from public.places p
   where p.id = new.place_id and not p.hidden and p.source_visible;
  if not found then raise exception 'place_hidden'; end if;
  return new;
end $$;
revoke all on function public.fill_saved_name() from public, anon, authenticated;
create trigger fill_saved_name before insert on public.saved_places
  for each row execute function public.fill_saved_name();
update public.saved_places s set place_name = p.name from public.places p where p.id = s.place_id;

-- 일정은 안을 복사할 때 가려진 곳이 섞여 있어도 저장되어야 하므로 이름만 채운다
create function public.fill_item_name() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.place_id is null then return new; end if;
  if (tg_op = 'INSERT' and new.custom_name is null)
     or (tg_op = 'UPDATE' and new.place_id is distinct from old.place_id) then
    -- 가려진 곳의 이름은 내주지 않는다. 안을 복사할 때는 화면이 원래 이름을 함께 보낸다
    select p.name into new.custom_name from public.places p
     where p.id = new.place_id and not p.hidden and p.source_visible;
  end if;
  return new;
end $$;
revoke all on function public.fill_item_name() from public, anon, authenticated;
create trigger fill_item_name before insert or update on public.plan_items
  for each row execute function public.fill_item_name();
update public.plan_items i set custom_name = p.name from public.places p
 where p.id = i.place_id and i.custom_name is null and not p.hidden and p.source_visible;

-- 11. 가려진 장소가 하나라도 있는 코스와 추천 하루는 통째로 숨긴다 --------------
create function public.collection_open(cid text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.collection_places cp
    join public.places p on p.id = cp.place_id
    where cp.collection_id = cid and (p.hidden or not p.source_visible))
$$;
grant execute on function public.collection_open(text) to anon, authenticated, service_role;
drop policy read_all on public.collections;
create policy read_all on public.collections for select
  using (not hidden and (kind = 'bundle' or public.collection_open(id)));

-- 12. 안의 이름을 직접 정한다. 비어 있으면 화면이 A안, B안, C안으로 부른다 -------
alter table public.plans add column name text check (char_length(btrim(name)) between 1 and 20);

-- 5. 영업시간 막대: 공공데이터 글에서 만든 것과 사람이 확인한 것을 구분한다 ------
alter table public.opening_hours add column source text not null default 'checked'
  check (source in ('public', 'checked'));

-- 4, 8, 9. 지역, 끝나는 날(마감 표시), 배너 사진 --------------------------------
alter table public.collections    add column region_code text;
alter table public.support_guides add column region_codes text[] not null default '{}';
alter table public.support_guides add column ends_on date;
alter table public.banners        add column region_code text;
alter table public.banners        add column photo_url text;

-- 15. 만 14세 확인 전에는 저장하지 않는다. 신고는 한 사람이 후기 하나에 한 번 ----
create function public.age_confirmed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.age_confirmed_at is not null)
$$;
revoke all on function public.age_confirmed() from public, anon;
grant execute on function public.age_confirmed() to authenticated, service_role;
create policy age_insert on public.saved_places as restrictive for insert to authenticated with check (public.age_confirmed());
create policy age_insert on public.trips        as restrictive for insert to authenticated with check (public.age_confirmed());
create policy age_insert on public.reviews      as restrictive for insert to authenticated with check (public.age_confirmed());
create policy age_insert on public.reports      as restrictive for insert to authenticated with check (public.age_confirmed());

create unique index reports_once on public.reports (review_id, reporter_id);

-- 공개 후기: 다녀온 날짜는 본인만 본다. 남에게는 달까지만 보인다 ----------------
create view public.public_reviews as
  select r.id, r.place_id, r.collection_id, r.visit_month, r.answers, r.body, r.created_at,
         coalesce(p.display_name, '탈퇴한 사용자') as author
  from public.reviews r
  left join public.profiles p on p.id = r.user_id
  where not r.hidden
    and (r.place_id is null or exists (select 1 from public.places x
          where x.id = r.place_id and not x.hidden and x.source_visible))
    and (r.collection_id is null or exists (select 1 from public.collections c
          where c.id = r.collection_id and not c.hidden
            and (c.kind = 'bundle' or public.collection_open(c.id))));
revoke all on public.public_reviews from anon, authenticated;
grant select on public.public_reviews to anon, authenticated, service_role;

commit;
