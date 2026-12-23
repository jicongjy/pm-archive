# 혼행 뒷단 (DB)

## 순서

| 순서 | 할 일 | 확인 |
|---|---|---|
| 1 | Supabase 프로젝트를 만든다(서울, Free) | 대시보드에 프로젝트가 보인다 |
| 2 | SQL Editor에 `001_tables.sql` 전체를 붙여 넣고 실행 | Table Editor에 `places` 등 17개 표 |
| 3 | 저장소의 `.env`에 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 두 줄 추가 | 비밀 키는 대화창이나 화면 코드에 넣지 않는다 |
| 4 | `python3 honhaeng-backend/load_places.py --details` | 다섯 지역 983곳 |
| 5 | `python3 honhaeng-backend/load_places.py` | 전국 약 52,000곳 |

4번을 먼저 하고 5번을 해도, 다시 돌려도 상세 정보와 운영자 칸은 지워지지 않는다.

## 바뀐 장소 매일 받기

`sync_places.py`가 지난 성공일 하루 전부터 오늘까지 바뀐 곳만 받아 반영한다. 내려간 곳은 지우지 않고 가린다. 직접 실행: `python3 honhaeng-backend/sync_places.py`

자동 실행은 `.github/workflows/honhaeng-sync.yml`(매일 04:30)이다. 켜려면 두 가지가 필요하다.

| 순서 | 할 일 |
|---|---|
| 1 | GitHub 저장소의 Settings, Secrets and variables, Actions에서 `PUBLIC_DATA`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` 세 개를 만든다. 값은 `.env`의 것 |
| 2 | 워크플로와 `honhaeng-backend` 폴더를 `main` 브랜치에 올린다. 그전에는 예약이 돌지 않는다 |

31일 넘게 받지 못하면 멈춘다. 그때는 `load_places.py`로 전체를 다시 받는다.

## 설계안에서 바꾼 것

| 설계안 | 코드 | 이유 |
|---|---|---|
| 방문 표 | 일정 항목의 `visited_at` | 화면의 다녀왔어요가 일정 항목에 있다 |
| 코스, 추천 하루, 홈 묶음 | `collections` 표 하나 | 모두 장소를 순서로 묶은 것 |
| 후기를 모두가 읽음 | `public_reviews` 보기로 읽음 | 작성자 번호가 밖으로 나가지 않게 |

## 시험한 것과 안 한 것

2026-12-23에 이 컴퓨터의 임시 DB에서 Supabase의 로그인 부분을 흉내 내어 시험했다.

- 확인함: 표 생성, 접근 제한과 탈퇴 38가지, 받아 넣기 코드의 다시 실행(운영자 칸 유지), 전국 52,145곳 받기(저장 없이)
- 실제 Supabase(서울, Free)에 적용: 표 생성 성공, 전국 52,145곳 저장(상세 983곳, 지역 코드 없는 곳 1,036곳)
- 실제 DB에서 확인: 모든 표에 접근 제한 켜짐, 로그인 없이 장소 읽기만 되고 고치기, 여행 읽기, 탈퇴 함수는 막힘
- 확인 못 함: 구글 로그인, 로그인한 이용자의 저장과 탈퇴, 키를 넣은 화면 연결

## 아직 없는 것

- 매일 받기의 자동 예약 켜기(손으로 실행은 12-23에 성공: 고친 곳 1,967, 상세 다시 받음 21). GitHub 서버에서 공공데이터에 접속되는지, 실제로 가려지는 장소가 있을 때의 동작은 확인 못 함
- 전국 장소의 영업시간 같은 상세 정보(곳마다 따로 불러야 한다)
- 사진이 없는 곳, 지역 코드가 없는 곳(약 1,000곳) 처리
