-- 혼행 운영자 화면: 코스 검토 표시와 한 번에 처리. 004 다음에 한 번만 실행한다.
begin;

-- 1. 검토를 끝낸 날 (비어 있으면 검토 전)
alter table public.collections add column reviewed_at timestamptz;

-- 2. 코스 목록에 검토 표시를 함께 돌려준다
create or replace function public.admin_courses() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query select public.course_json(c.id) || jsonb_build_object('reviewed_at', c.reviewed_at)
    from public.collections c where c.kind = 'course' order by c.region_code, c.position, c.title;
end $$;

-- 3. 검토 표시. updated_at은 바꾸지 않아 고치던 화면의 저장이 막히지 않는다
create function public.set_courses_reviewed(p_ids text[], p_reviewed boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  perform public.require_admin();
  for r in select id from public.collections
           where id = any(p_ids) and kind = 'course' and (reviewed_at is not null) is distinct from p_reviewed
           order by id for update
  loop
    update public.collections set reviewed_at = case when p_reviewed then now() end where id = r.id;
    perform public.log_admin(case when p_reviewed then 'course_reviewed' else 'course_unreviewed' end, r.id, null, null);
    n := n + 1;
  end loop;
  return n;
end $$;

-- 4. 여러 코스 노출, 숨김. 하나씩 누른 것과 같은 기록을 남긴다
create function public.set_courses_hidden(p_ids text[], p_hidden boolean) returns int
language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  perform public.require_admin();
  for r in select id from public.collections
           where id = any(p_ids) and kind = 'course' and hidden is distinct from p_hidden order by id
  loop
    perform public.set_course_hidden(r.id, p_hidden);
    n := n + 1;
  end loop;
  return n;
end $$;

-- 5. 여러 장소의 노출 분류
create function public.set_places_category(p_ids text[], p_category text) returns int
language plpgsql security definer set search_path = '' as $$
declare r record; old jsonb; n int := 0;
begin
  perform public.require_admin();
  if nullif(p_category, '') is null then raise exception 'category_required'; end if;
  for r in select id from public.places
           where id = any(p_ids) and screen_category is distinct from p_category order by id for update
  loop
    old := public.place_json(r.id);
    update public.places set screen_category = p_category where id = r.id;
    perform public.log_admin('place_save', r.id, old, public.place_json(r.id));
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.set_courses_reviewed(text[], boolean), public.set_courses_hidden(text[], boolean),
  public.set_places_category(text[], text) from public, anon, authenticated;
grant execute on function public.set_courses_reviewed(text[], boolean), public.set_courses_hidden(text[], boolean),
  public.set_places_category(text[], text) to authenticated, service_role;

commit;
