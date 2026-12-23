#!/usr/bin/env python3
"""공공데이터의 전국 장소를 Supabase의 places 표에 넣는다.

  python3 honhaeng-backend/load_places.py --dry-run     받기만 해 보고 넣지 않는다
  python3 honhaeng-backend/load_places.py               전국 기본 정보를 넣는다
  python3 honhaeng-backend/load_places.py --details     이미 받아 둔 다섯 지역의 상세 정보를 넣는다

.env에서 Public_data, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY를 읽는다.
키는 화면에 출력하지 않는다. 같은 것을 다시 돌려도 중복되지 않고,
운영자가 채우는 칸(screen_category, hidden)과 직접 넣은 장소는 건드리지 않는다.
"""
import argparse
import datetime
import json
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
KTO = "https://apis.data.go.kr/B551011/KorService2/areaBasedList2"
DETAILS = ROOT / "docs" / "261222_혼행_공공데이터_장소_홍지영.json"
PHONE = re.compile(r"\(?\b0\d{1,2}\)?[-.\s]\d{3,4}[-.\s]\d{4}\b|\b1\d{3}-\d{4}\b")
PAGE = 200
BATCH = 500


def read_env(path):
    env = {}
    for line in pathlib.Path(path).read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            key, value = line.split("=", 1)
            env[key.strip()] = value.strip().strip("\"'")
    return env


def need(env, *names):
    missing = [n for n in names if not env.get(n)]
    if missing:
        sys.exit(".env에 값이 없어요: " + ", ".join(missing))


def fetch_page(key, page):
    query = urllib.parse.urlencode(dict(MobileOS="ETC", MobileApp="honhaeng", _type="json",
                                        arrange="A", numOfRows=PAGE, pageNo=page))
    encoded = key if "%" in key else urllib.parse.quote(key, safe="")
    try:
        with urllib.request.urlopen(f"{KTO}?serviceKey={encoded}&{query}", timeout=60) as res:
            body = res.read().decode("utf-8")
        data = json.loads(body)["response"]["body"]
    except Exception as error:  # 오류 글에 주소(키 포함)가 섞이지 않게 종류만 알린다
        sys.exit(f"공공데이터 {page}번째 쪽을 받지 못했어요: {type(error).__name__}")
    items = data["items"]["item"] if data["items"] else []
    return items, int(data["totalCount"])


def text(value):
    return PHONE.sub("", value or "").strip() or None


def number(value):
    try:
        return float(value) or None
    except (TypeError, ValueError):
        return None


def day(value):
    try:
        return datetime.datetime.strptime((value or "")[:8], "%Y%m%d").date().isoformat()
    except ValueError:
        return None


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def basic_row(item, stamp):
    address = f"{item.get('addr1', '')} {item.get('addr2', '')}".strip()
    return {
        "id": item["contentid"],
        "region_code": item.get("lDongRegnCd") or None,
        "signgu_code": item.get("lDongSignguCd") or None,
        "type_id": item.get("contenttypeid") or None,
        "name": text(item.get("title")),
        "address": text(address),
        "lat": number(item.get("mapy")),
        "lng": number(item.get("mapx")),
        "photo_url": item.get("firstimage") or None,
        "photo_license": item.get("cpyrhtDivCd") or None,
        "source_modified": day(item.get("modifiedtime")),
        "fetched_at": stamp,
    }


def detail_rows():
    doc = json.loads(DETAILS.read_text(encoding="utf-8"))
    codes = {"공주": ("44", "150"), "청도": ("47", "820"), "삼척": ("51", "230"),
             "영월": ("51", "750"), "하동": ("48", "850")}
    fetched = doc["fetched"] + "T00:00:00+00:00"
    rows = []
    for region, places in doc["regions"].items():
        for p in places:
            if not p.get("detail"):
                continue
            rows.append({
                "id": p["id"], "region_code": codes[region][0], "signgu_code": codes[region][1],
                "type_id": p["typeId"], "name": p["name"], "address": p.get("address") or None,
                "lat": number(p.get("lat")), "lng": number(p.get("lng")),
                "photo_url": p.get("photo"), "photo_license": p.get("photoLicense"),
                "source_modified": day(p.get("modified")), "fetched_at": fetched,
                "hours_text": p.get("hours"), "closed_text": p.get("closed"),
                "parking_text": p.get("parking"), "fee_text": p.get("fee"),
                "menu_text": p.get("menu"), "menus_text": p.get("menus"),
                "takeout_text": p.get("takeout"), "detail_fetched_at": fetched,
            })
    return rows


def send(env, table, rows, upsert=True):
    key = env["SUPABASE_SERVICE_ROLE_KEY"]
    headers = {"apikey": key, "Content-Type": "application/json",
               "Prefer": "return=minimal" + (",resolution=merge-duplicates" if upsert else "")}
    if not key.startswith("sb_"):  # 예전 방식의 키는 이 줄이 더 필요하다
        headers["Authorization"] = "Bearer " + key
    base = re.sub(r"/rest/v1$", "", env["SUPABASE_URL"].rstrip("/"))  # API 주소를 적어도 된다
    url = base + "/rest/v1/" + table + ("?on_conflict=id" if upsert else "")
    request = urllib.request.Request(url, data=json.dumps(rows).encode(), headers=headers, method="POST")
    try:
        urllib.request.urlopen(request, timeout=60).close()
    except urllib.error.HTTPError as error:
        sys.exit(f"{table} 저장 실패: HTTP {error.code} {error.read()[:300].decode('utf-8', 'replace')}")
    except urllib.error.URLError as error:
        sys.exit(f"{table} 저장 실패: {error.reason}")


def save(env, rows):
    for start in range(0, len(rows), BATCH):
        send(env, "places", rows[start:start + BATCH])
        print(f"  {min(start + BATCH, len(rows))}/{len(rows)} 저장")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dry-run", action="store_true", help="저장하지 않는다")
    parser.add_argument("--details", action="store_true", help="다섯 지역 상세 정보를 넣는다")
    parser.add_argument("--max-pages", type=int, help="시험용으로 앞쪽 몇 쪽만 받는다")
    parser.add_argument("--env-file", default=ROOT / ".env")
    args = parser.parse_args()
    env = read_env(args.env_file)
    if not args.dry_run:
        need(env, "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY")

    if args.details:
        rows = detail_rows()
        print(f"상세 정보 {len(rows)}곳")
    else:
        need(env, "Public_data")
        stamp, found, page = now(), {}, 1
        while True:
            items, total = fetch_page(env["Public_data"], page)
            for item in items:
                row = basic_row(item, stamp)
                if row["name"]:
                    found[row["id"]] = row  # 쪽 사이에 같은 곳이 두 번 오면 한 번만
            if page == 1 or page % 20 == 0:
                print(f"  {page}쪽, {len(found)}/{total}")
            if not items or page * PAGE >= total or page == args.max_pages:
                break
            page += 1
        rows = list(found.values())
        print(f"받은 장소 {len(rows)}곳 (전체 {total}곳)")

    if args.dry_run:
        filled = {k: sum(r[k] is not None for r in rows) for k in ("region_code", "lat", "photo_url")}
        size = len(json.dumps(rows, ensure_ascii=False).encode())
        print(f"저장하지 않았어요. 지역 코드 {filled['region_code']}, 좌표 {filled['lat']}, "
              f"사진 {filled['photo_url']}, 크기 {size / 1024 / 1024:.1f}MB")
        return
    save(env, rows)
    send(env, "sync_log", [{"changed": len(rows), "ok": True, "note": "상세" if args.details else "기본"}], upsert=False)
    print("끝")


if __name__ == "__main__":
    main()
