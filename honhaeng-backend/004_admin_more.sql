-- 혼행: 운영자의 신고 처리, 장소, 지원 안내, 배너 저장과 할 일 (2026-12-24)
-- 003을 실행한 뒤 한 번만 실행한다. 전부 되거나 전부 안 된다.
-- 003과 같은 방식이다. 운영자는 표를 직접 고치지 않고 아래 함수로만 읽고 저장하며, 저장은 처리 기록에 남는다.
begin;

-- 1. 더 필요한 칸 --------------------------------------------------------------
alter table public.reviews add column temp_until date;                 -- 임시 가림 기한
alter table public.reviews add column hours_checked_at timestamptz;    -- '영업시간이 달랐어요'를 확인한 때
alter table public.reports drop constraint reports_status_check;
alter table public.reports add constraint reports_status_check check (status in ('new','temp','hidden','kept'));
alter table public.reports add column note text check (char_length(note) <= 500);
alter table public.reports add column handled_at timestamptz;
alter table public.reports add column notified_at timestamptz;

-- 2. 운영자가 가리거나 되돌리는 것은 '다시 쓰기 막기' 검사를 받지 않는다 -------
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
  if tg_op = 'UPDATE' and new.user_id is not distinct from old.user_id
     and new.place_id is not distinct from old.place_id
     and new.collection_id is not distinct from old.collection_id
     and new.visit_month = old.visit_month and new.visit_day is not distinct from old.visit_day
     -- 작성자가 글이나 답을 고치면 검사를 그대로 받는다
     and new.body is not distinct from old.body and new.answers is not distinct from old.answers then
    return new;
  end if;
  -- 가려진 장소에는 새 후기를 받지 않는다
  if tg_op = 'INSERT' and new.place_id is not null and not exists (
       select 1 from public.places p where p.id = new.place_id and not p.hidden and p.source_visible) then
    raise exception 'place_hidden';
  end if;
  if exists (select 1 from public.review_blocks b where b.user_id = new.user_id
             and b.place_id is not distinct from new.place_id
             and b.collection_id is not distinct from new.collection_id
             and b.visit_month = new.visit_month
             and (b.visit_day is null or new.visit_day is null or b.visit_day = new.visit_day)) then
    raise exception 'review_blocked';
  end if;
  return new;
end $$;

create function public.log_admin(p_action text, p_target text, p_before jsonb, p_after jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (user_id, action, target, before, after)
  values (auth.uid(), p_action, p_target, p_before, p_after)
$$;

-- 3. 신고 ----------------------------------------------------------------------
create function public.admin_reports() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select jsonb_build_object(
      'id', r.id, 'review_id', r.review_id, 'reason', r.reason, 'detail', r.detail, 'status', r.status,
      'note', r.note, 'created_at', r.created_at, 'handled_at', r.handled_at, 'notified_at', r.notified_at,
      'body', v.body, 'answers', v.answers, 'until', v.temp_until,
      'place', coalesce(p.name, c.title), 'author', coalesce(u.display_name, '탈퇴한 사용자'),
      'same', (select count(*) from public.reports x where x.review_id = r.review_id),
      'author_hidden', (select count(*) from public.reviews x where x.user_id = v.user_id and x.hidden and x.id <> v.id))
    from public.reports r
    left join public.reviews v on v.id = r.review_id
    left join public.places p on p.id = v.place_id
    left join public.collections c on c.id = v.collection_id
    left join public.profiles u on u.id = v.user_id
    order by r.created_at desc;
end $$;

-- 같은 후기의 신고는 한 번에 같은 결과로 닫는다. 'kept'는 가린 글을 되돌리는 데도 쓴다
create function public.handle_review(p_review uuid, p_status text, p_note text default '') returns int
language plpgsql security definer set search_path = '' as $$
declare old jsonb; n int;
begin
  perform public.require_admin();
  if p_status is null or p_status not in ('temp','hidden','kept') then raise exception 'bad_status'; end if;
  if p_status = 'kept' and btrim(coalesce(p_note, '')) = '' then raise exception 'note_required'; end if;
  select jsonb_build_object('hidden', v.hidden, 'temp_until', v.temp_until) into old
    from public.reviews v where v.id = p_review for update;
  if not found then raise exception 'not_found'; end if;
  -- 블라인드한 글을 임시 블라인드로 바꾸지 않는다. 먼저 해제해야 한다
  if p_status = 'temp' and (old->>'hidden')::boolean and old->>'temp_until' is null then
    raise exception 'already_hidden';
  end if;
  update public.reviews set
    hidden = p_status <> 'kept',
    hidden_at = case when p_status = 'kept' then null else coalesce(hidden_at, now()) end,
    -- 이미 임시 블라인드 중이면 처음 만료일을 그대로 둔다
    temp_until = case when p_status = 'temp' then coalesce(temp_until, (now() at time zone 'Asia/Seoul')::date + 30) end
  where id = p_review;
  update public.reports set status = p_status, note = nullif(btrim(p_note), ''), handled_at = now(), notified_at = null
  where review_id = p_review;
  get diagnostics n = row_count;
  perform public.log_admin('review_' || p_status, p_review::text, old, jsonb_build_object('note', p_note, 'reports', n));
  return n;
end $$;

create function public.mark_notified(p_review uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.reports set notified_at = now() where review_id = p_review and status <> 'new';
  if not found then raise exception 'not_found'; end if;
  perform public.log_admin('review_notified', p_review::text, null, null);
end $$;

-- 4. 영업시간이 달랐다는 답 ----------------------------------------------------
create function public.admin_hours_answers() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select jsonb_build_object('id', v.id, 'place_id', v.place_id, 'name', p.name, 'region_code', p.region_code, 'visit_month', v.visit_month)
    from public.reviews v join public.places p on p.id = v.place_id
    where v.answers->'hours' ? '영업시간이 안내와 달랐어요' and v.hours_checked_at is null and not v.hidden
    order by v.created_at;
end $$;

create function public.mark_hours_checked(p_review uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.reviews set hours_checked_at = now() where id = p_review;
  if not found then raise exception 'not_found'; end if;
  perform public.log_admin('hours_checked', p_review::text, null, null);
end $$;

-- 5. 장소 ----------------------------------------------------------------------
create function public.place_json(pid text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'category', p.screen_category, 'hidden', p.hidden,
    'source_visible', p.source_visible, 'hours_text', p.hours_text, 'closed_text', p.closed_text,
    'facts', coalesce((select jsonb_agg(jsonb_build_object('item', f.item, 'value', f.value, 'checked_on', f.checked_on,
        'method', f.method, 'source_note', f.source_note) order by f.item) from public.verified_facts f where f.place_id = p.id), '[]'::jsonb),
    'hours', coalesce((select jsonb_agg(jsonb_build_object('weekday', h.weekday, 'opens', h.opens, 'closes', h.closes, 'source', h.source)
        order by h.weekday, h.opens) from public.opening_hours h where h.place_id = p.id), '[]'::jsonb),
    'courses', (select count(distinct cp.collection_id) from public.collection_places cp where cp.place_id = p.id))
  from public.places p where p.id = pid
$$;

create function public.admin_place(p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return public.place_json(p_id);
end $$;

create function public.save_place(p_id text, p_category text, p_hidden boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform public.require_admin();
  old := public.place_json(p_id);
  update public.places set screen_category = nullif(p_category, ''), hidden = p_hidden where id = p_id;
  if not found then raise exception 'not_found'; end if;
  perform public.log_admin('place_save', p_id, old, public.place_json(p_id));
  return public.place_json(p_id);
end $$;

-- 내용이 비어 있으면 지운다. 날짜와 방법이 없으면 저장하지 않는다
create function public.save_fact(p_place text, p_item text, p_value text, p_checked_on date default null,
  p_method text default null, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform public.require_admin();
  old := public.place_json(p_place);
  if old is null then raise exception 'not_found'; end if;
  if btrim(coalesce(p_value, '')) = '' then
    delete from public.verified_facts where place_id = p_place and item = p_item;
  else
    if p_checked_on is null or p_method is null then raise exception 'fact_needs_date_method'; end if;
    if p_checked_on > (now() at time zone 'Asia/Seoul')::date then raise exception 'future_date'; end if;
    insert into public.verified_facts (place_id, item, value, checked_on, method, source_note)
    values (p_place, p_item, btrim(p_value), p_checked_on, p_method, p_note)
    on conflict (place_id, item) do update set value = excluded.value, checked_on = excluded.checked_on,
      method = excluded.method, source_note = excluded.source_note;
  end if;
  perform public.log_admin('fact_save', p_place, old->'facts', public.place_json(p_place)->'facts');
  return public.place_json(p_place);
end $$;

-- p_rows: [{"weekday":1,"opens":600,"closes":1080}]. 쉬는 시간이 있으면 두 줄. 빈 목록이면 확인한 시간을 지운다
create function public.save_hours(p_place text, p_rows jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  perform public.require_admin();
  old := public.place_json(p_place);
  if old is null then raise exception 'not_found'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array' then raise exception 'bad_hours'; end if;
  -- 확인한 시간을 넣으면 공공데이터에서 만든 줄은 함께 없앤다
  delete from public.opening_hours where place_id = p_place and (source = 'checked' or jsonb_array_length(p_rows) > 0);
  insert into public.opening_hours (place_id, weekday, opens, closes, source)
  select p_place, (e->>'weekday')::smallint, (e->>'opens')::smallint, (e->>'closes')::smallint, 'checked'
  from jsonb_array_elements(p_rows) e;
  perform public.log_admin('hours_save', p_place, old->'hours', public.place_json(p_place)->'hours');
  return public.place_json(p_place);
end $$;

-- 6. 지원 안내와 배너 -----------------------------------------------------------
create function public.admin_guides() returns setof public.support_guides
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query select * from public.support_guides order by title;
end $$;

-- p: {"id","title","body","link","region_codes":[],"checked_on","ends_on","hidden"}. id가 없으면 숨김으로 새로 만든다
create function public.save_guide(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare gid text := coalesce(p->>'id', 'g-' || gen_random_uuid()); old jsonb;
begin
  perform public.require_admin();
  if btrim(coalesce(p->>'title', '')) = '' then raise exception 'title_required'; end if;
  if coalesce(p->>'checked_on', '') = '' then raise exception 'checked_on_required'; end if;
  if coalesce(p->>'link', '') <> '' and p->>'link' !~ '^https://' then raise exception 'bad_link'; end if;
  select to_jsonb(g) into old from public.support_guides g where g.id = gid for update;
  if p->>'id' is not null and old is null then raise exception 'not_found'; end if;
  insert into public.support_guides (id, title, body, checked_on, hidden, region_codes, ends_on)
  values (gid, btrim(p->>'title'), jsonb_build_object('text', coalesce(p->>'body', ''), 'link', coalesce(p->>'link', '')),
          (p->>'checked_on')::date, coalesce((p->>'hidden')::boolean, true),
          array(select jsonb_array_elements_text(coalesce(p->'region_codes', '[]'::jsonb))), nullif(p->>'ends_on', '')::date)
  on conflict (id) do update set title = excluded.title, body = excluded.body, checked_on = excluded.checked_on,
    hidden = case when p ? 'hidden' then excluded.hidden else support_guides.hidden end,
    region_codes = excluded.region_codes, ends_on = excluded.ends_on;
  perform public.log_admin('guide_save', gid, old, p);
  return gid;
end $$;

create function public.admin_banners() returns setof public.banners
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query select * from public.banners order by position, id;
end $$;

create function public.save_banner(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare bid text := coalesce(p->>'id', 'b-' || gen_random_uuid()); old jsonb;
begin
  perform public.require_admin();
  if btrim(coalesce(p->>'title', '')) = '' then raise exception 'title_required'; end if;
  if (coalesce(p->>'button_label', '') = '') <> (coalesce(p->>'link', '') = '') then raise exception 'button_and_link'; end if;
  if coalesce(p->>'link', '') <> '' and p->>'link' !~ '^https://' then raise exception 'bad_link'; end if;
  if coalesce(p->>'photo_url', '') <> '' and p->>'photo_url' !~ '^https://' then raise exception 'bad_link'; end if;
  select to_jsonb(b) into old from public.banners b where b.id = bid for update;
  if p->>'id' is not null and old is null then raise exception 'not_found'; end if;
  insert into public.banners (id, title, body, button_label, link, position, hidden, region_code, photo_url)
  values (bid, btrim(p->>'title'), p->>'body', nullif(p->>'button_label', ''), nullif(p->>'link', ''),
          (select coalesce(max(position), 0) + 1 from public.banners), coalesce((p->>'hidden')::boolean, true),
          nullif(p->>'region_code', ''), nullif(p->>'photo_url', ''))
  on conflict (id) do update set title = excluded.title, body = excluded.body, button_label = excluded.button_label,
    link = excluded.link, hidden = case when p ? 'hidden' then excluded.hidden else banners.hidden end,
    region_code = excluded.region_code, photo_url = excluded.photo_url;
  perform public.log_admin('banner_save', bid, old, p);
  return bid;
end $$;

-- p_ids를 적은 순서대로 배너 순서를 다시 매긴다
create function public.order_banners(p_ids text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  update public.banners b set position = x.n from unnest(p_ids) with ordinality as x(id, n) where b.id = x.id;
  perform public.log_admin('banner_order', 'banners', null, to_jsonb(p_ids));
end $$;

-- 7. 할 일과 처리 기록 ----------------------------------------------------------
create function public.admin_todo() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Seoul')::date;
begin
  perform public.require_admin();
  return jsonb_build_object(
    'new_reports', (select count(*) from public.reports where status = 'new'),
    'temp_due', (select count(*) from public.reviews where hidden and temp_until <= today + 7),
    'not_notified', (select count(*) from public.reports where status <> 'new' and notified_at is null),
    'gone_courses', (select count(*) from public.collections c where c.kind = 'course' and not c.hidden and not public.collection_open(c.id)),
    'guides', (select count(*) from public.support_guides g where not g.hidden and (g.ends_on <= today + 14 or g.checked_on <= today - 30)),
    'hours_answers', (select count(*) from public.reviews v where v.place_id is not null
        and v.answers->'hours' ? '영업시간이 안내와 달랐어요' and v.hours_checked_at is null and not v.hidden),
    'last_sync', (select to_jsonb(s) from public.sync_log s order by s.id desc limit 1));
end $$;

create function public.admin_log_list(p_limit int default 200) returns setof public.admin_log
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query select * from public.admin_log order by id desc limit least(greatest(p_limit, 1), 500);
end $$;

-- 8. 누가 부를 수 있나 ---------------------------------------------------------
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
    'log_admin','place_json','admin_reports','handle_review','mark_notified','admin_hours_answers','mark_hours_checked',
    'admin_place','save_place','save_fact','save_hours','admin_guides','save_guide','admin_banners','save_banner',
    'order_banners','admin_todo','admin_log_list')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    -- log_admin과 place_json은 안에서만 쓴다
    if f::text !~ '^(public\.)?(log_admin|place_json)\(' then
      execute format('grant execute on function %s to authenticated, service_role', f);
    end if;
  end loop;
end $$;

commit;
