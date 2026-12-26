# 바뀐 장소 매일 받기 (Supabase에서 실행)

`index.ts`는 `../../sync_places.py`와 같은 일을 Supabase 서버에서 한다. 가짜 응답 시험 13개를 통과했고 파이썬 코드와 만드는 값이 같다. 2026-12-27에 Supabase에 올렸다. 함수 주소는 자동으로 붙은 `hyper-responder`다(화면의 이름을 바꿔도 주소는 그대로). Verify JWT를 끄고 `project_url`, `sync_secret`을 만들었다. 값을 넣고 저장 없는 시험에 성공했다(200, 고칠 곳 380, 내려간 곳 16). 실제 받기도 성공했다(396곳 반영, 상세 다시 받음 12, 실패 0, 남음 0, 약 4초). 자동 실행(`honhaeng-sync`, 매일 04:30)을 등록했다. 첫 자동 실행 결과는 확인 전이다.

아래 순서로 한 번만 설정한다. 비밀 값은 Supabase 화면에만 넣고 채팅이나 파일에 적지 않는다.

## 1. 코드 올리기
대시보드의 **Edge Functions**에서 **Deploy a new function**, **Via Editor**를 고른다. 내용은 `index.ts` 전체. 배포 뒤 이 함수의 설정에서 **Verify JWT**를 끈다(암호를 함수가 직접 확인한다).

## 2. 암호 만들기 (SQL Editor)
`여기에프로젝트주소`만 자기 주소로 바꾼다. 주소는 **Project Settings**의 **Data API**에 있다.

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret('https://여기에프로젝트주소.supabase.co', 'project_url');
select vault.create_secret(gen_random_uuid()::text, 'sync_secret');
select decrypted_secret from vault.decrypted_secrets where name = 'sync_secret';
```

## 3. 값 넣기
**Edge Functions**의 **Secrets**에 두 개를 넣는다.

| 이름 | 값 |
|---|---|
| `PUBLIC_DATA` | 공공데이터 키 |
| `SYNC_SECRET` | 2번 마지막 결과 |

## 4. 저장 없이 시험 (SQL Editor)

```sql
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/hyper-responder?dry',
  headers := jsonb_build_object('x-sync-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'sync_secret')),
  timeout_milliseconds := 150000
);
```

1분쯤 뒤에 확인한다. `status_code`가 200이고 `content`에 바뀐 곳 수(`shown`, `gone`)가 나오면 된다.

```sql
select status_code, error_msg, content from net._http_response order by id desc limit 1;
```

## 5. 실제로 한 번 받기
4번의 첫 글에서 `?dry`를 지우고 실행한다. 결과는 3분쯤 뒤 기록 표에서 본다.

```sql
select ran_at, changed, ok, note from public.sync_log order by id desc limit 3;
```

## 6. 매일 새벽 4시 30분에 자동 실행
5번이 성공한 뒤에만 켠다.

```sql
select cron.schedule('honhaeng-sync', '30 19 * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/hyper-responder',
    headers := jsonb_build_object('x-sync-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'sync_secret'))
  );
$$);
```

끄기: `select cron.unschedule('honhaeng-sync');`

며칠 잘 도는 것을 본 뒤 Mac 예약을 끈다(`../../README.md`의 "바뀐 장소 매일 받기").
