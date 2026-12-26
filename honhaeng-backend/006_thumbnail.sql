-- 혼행: 코스 썸네일 값. 005 다음에 한 번만 실행한다.
-- 이미지를 저장하지 않고 값만 저장한다. 화면이 값으로 그린다.
begin;

alter table public.collections add column thumb jsonb;  -- 비어 있으면 기본 모양

create or replace function public.admin_courses() returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query select public.course_json(c.id) || jsonb_build_object('reviewed_at', c.reviewed_at, 'thumb', c.thumb)
    from public.collections c where c.kind = 'course' order by c.region_code, c.position, c.title;
end $$;

-- {"place_id","title","background","accent","symbol","x","y","scale"}. null이면 기본 모양으로 되돌린다
create function public.set_course_thumb(p_id text, p_thumb jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare old jsonb; clean jsonb;
begin
  perform public.require_admin();
  select c.thumb into old from public.collections c where c.id = p_id and c.kind = 'course' for update;
  if not found then raise exception 'not_found'; end if;
  if p_thumb is not null and jsonb_typeof(p_thumb) <> 'null' then
    if coalesce(p_thumb->>'background', '') !~ '^#[0-9a-fA-F]{6}$' or coalesce(p_thumb->>'accent', '') !~ '^#[0-9a-fA-F]{6}$'
       or coalesce(p_thumb->>'symbol', '') not in ('original', 'meal', 'walk', 'train', 'bookshop', 'river')
       or char_length(coalesce(p_thumb->>'title', '')) > 100
       or coalesce((p_thumb->>'x')::numeric, 0) not between -400 and 400
       or coalesce((p_thumb->>'y')::numeric, 0) not between -300 and 300
       or coalesce((p_thumb->>'scale')::numeric, 1) not between 1 and 2.5 then
      raise exception 'bad_thumb';
    end if;
    -- 잘라 써도 되는 1유형 사진만 받는다
    if coalesce(p_thumb->>'place_id', '') <> '' and not exists (
         select 1 from public.places p where p.id = p_thumb->>'place_id' and p.photo_url is not null and p.photo_license = 'Type1') then
      raise exception 'bad_photo';
    end if;
    select jsonb_object_agg(key, value) into clean from jsonb_each(p_thumb)
      where key in ('place_id', 'title', 'background', 'accent', 'symbol', 'x', 'y', 'scale');
  end if;
  update public.collections set thumb = clean where id = p_id;
  perform public.log_admin('course_thumb', p_id, old, clean);
  return clean;
end $$;

revoke all on function public.set_course_thumb(text, jsonb) from public, anon, authenticated;
grant execute on function public.set_course_thumb(text, jsonb) to authenticated, service_role;

commit;
