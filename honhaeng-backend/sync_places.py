#!/usr/bin/env python3
"""공공데이터에서 바뀐 장소만 받아 Supabase의 places 표를 고친다.

  python3 honhaeng-backend/sync_places.py --dry-run     몇 곳이 바뀌었는지만 본다
  python3 honhaeng-backend/sync_places.py               지난 성공 뒤로 바뀐 것을 반영한다

값은 환경 변수에서 읽고, 없으면 .env에서 읽는다.
운영자가 채우는 칸(screen_category, hidden), 직접 넣은 장소, 확인한 정보는 건드리지 않는다.
공공데이터에서 내려간 장소는 지우지 않고 source_visible만 끈다.
"""
import argparse
import datetime
import json
import os
import pathlib
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

import load_places as load

KTO = "https://apis.data.go.kr/B551011/KorService2/"
KST = datetime.timezone(datetime.timedelta(hours=9))
MAX_DAYS = 31
DETAIL_FIELDS = {
    "hours_text": ["usetime", "usetimeculture", "opentimefood", "opentime", "usetimeleports", "playtime"],
    "closed_text": ["restdate", "restdateculture", "restdatefood", "restdateshopping", "restdateleports"],
    "parking_text": ["parking", "parkingculture", "parkingfood", "parkingshopping", "parkingleports", "parkinglodging"],
    "fee_text": ["usefee", "usefeeleports", "usetimefestival"],
    "menu_text": ["firstmenu"],
    "menus_text": ["treatmenu"],
    "takeout_text": ["packing"],
}
MAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")


class Failed(Exception):
    pass


def settings(env_file):
    env = load.read_env(env_file) if pathlib.Path(env_file).exists() else {}
    for name in ("Public_data", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"):
        if os.environ.get(name):
            env[name] = os.environ[name]
    load.need(env, "Public_data", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY")
    return env


def kto(env, operation, **params):
    key = env["Public_data"]
    encoded = key if "%" in key else urllib.parse.quote(key, safe="")
    query = urllib.parse.urlencode(dict(MobileOS="ETC", MobileApp="honhaeng", _type="json", **params))
    try:
        with urllib.request.urlopen(f"{KTO}{operation}?serviceKey={encoded}&{query}", timeout=60) as res:
            body = json.loads(res.read().decode("utf-8"))["response"]["body"]
    except Exception as error:  # 오류 글에 주소(키 포함)가 섞이지 않게 종류만 알린다
        raise Failed(f"공공데이터 {operation} 실패: {type(error).__name__}")
    return (body["items"]["item"] if body["items"] else []), int(body.get("totalCount", 0))


def db(env, method, path, data=None, prefer="return=minimal"):
    key = env["SUPABASE_SERVICE_ROLE_KEY"]
    base = re.sub(r"/rest/v1$", "", env["SUPABASE_URL"].rstrip("/"))
    headers = {"apikey": key, "Content-Type": "application/json", "Prefer": prefer}
    if not key.startswith("sb_"):
        headers["Authorization"] = "Bearer " + key
    body = None if data is None else json.dumps(data).encode()
    request = urllib.request.Request(f"{base}/rest/v1/{path}", data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=60) as res:
            text = res.read().decode("utf-8")
    except urllib.error.HTTPError as error:
        raise Failed(f"DB {method} 실패: HTTP {error.code} {error.read()[:300].decode('utf-8', 'replace')}")
    except urllib.error.URLError as error:
        raise Failed(f"DB {method} 실패: {error.reason}")
    return json.loads(text) if text else []


def chunks(values, size):
    for start in range(0, len(values), size):
        yield values[start:start + size]


def start_day(env, today):
    """지난 성공일의 하루 전부터 다시 본다. 늦게 올라온 수정도 잡기 위해서다."""
    note = urllib.parse.quote("in.(기본,매일)", safe="(),.")
    rows = db(env, "GET", f"sync_log?select=ran_at&ok=eq.true&note={note}&order=ran_at.desc&limit=1", prefer="")
    if not rows:
        raise Failed("받은 기록이 없어요. load_places.py를 먼저 실행하세요")
    stamp = re.sub(r"\.\d+", "", rows[0]["ran_at"]).replace("Z", "+00:00")
    return datetime.datetime.fromisoformat(stamp).astimezone(KST).date() - datetime.timedelta(days=1)


def changed_items(env, first, today):
    if (today - first).days >= MAX_DAYS:
        raise Failed(f"{MAX_DAYS}일 넘게 비었어요. load_places.py로 전체를 다시 받으세요")
    found = {}
    day = first
    while day <= today:
        page, got = 1, 0
        while True:
            items, total = kto(env, "areaBasedSyncList2", modifiedtime=day.strftime("%Y%m%d"),
                               numOfRows=load.PAGE, pageNo=page)
            for item in items:
                found[item["contentid"]] = item  # 뒤 날짜의 상태가 이긴다
            got += len(items)
            if not items or got >= total:
                break
            page += 1
        day += datetime.timedelta(days=1)
    return found


def detail_of(env, place_id, type_id):
    items, _ = kto(env, "detailIntro2", contentId=place_id, contentTypeId=type_id)
    raw = items[0] if items else {}

    def clean(value):
        value = re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", "\n", value or ""))
        return MAIL.sub("", load.PHONE.sub("", value)).strip()

    return {column: " / ".join(clean(raw.get(n)) for n in names if clean(raw.get(n))) or None
            for column, names in DETAIL_FIELDS.items()}


def refresh_details(env, rows):
    """상세 정보를 이미 가진 장소만 다시 받는다."""
    types = {r["id"]: r["type_id"] for r in rows}
    done = failed = 0
    for ids in chunks(list(types), 100):
        had = db(env, "GET", f"places?select=id&detail_fetched_at=not.is.null&id=in.({','.join(ids)})", prefer="")
        for place in had:
            try:
                detail = detail_of(env, place["id"], types[place["id"]])
                detail["detail_fetched_at"] = load.now()
                db(env, "PATCH", f"places?id=eq.{place['id']}", detail)
                done += 1
            except Failed:
                failed += 1
    return done, failed


def run(env, dry_run):
    today = datetime.datetime.now(KST).date()
    first = start_day(env, today)
    found = changed_items(env, first, today)
    stamp = load.now()
    shown, gone = [], []
    for item in found.values():
        if item.get("showflag") == "0":
            gone.append(item["contentid"])
            continue
        row = load.basic_row(item, stamp)
        if row["name"]:
            row["source_visible"] = True
            shown.append(row)
    print(f"{first}부터 {today}까지: 추가하거나 고칠 곳 {len(shown)}, 내려간 곳 {len(gone)}")
    if dry_run:
        print("저장하지 않았어요")
        return
    for part in chunks(shown, load.BATCH):
        db(env, "POST", "places?on_conflict=id", part, "return=minimal,resolution=merge-duplicates")
    for ids in chunks(gone, 100):  # 우리에게 있는 곳만 끈다. 없는 곳은 만들지 않는다
        db(env, "PATCH", f"places?id=in.({','.join(ids)})", {"source_visible": False, "fetched_at": stamp})
    done, failed = refresh_details(env, shown)
    print(f"상세 정보 다시 받음 {done}, 실패 {failed}")
    db(env, "POST", "sync_log", [{"changed": len(shown) + len(gone), "ok": True, "note": "매일"}])
    print("끝")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--dry-run", action="store_true", help="저장하지 않는다")
    parser.add_argument("--env-file", default=load.ROOT / ".env")
    args = parser.parse_args()
    env = settings(args.env_file)
    try:
        run(env, args.dry_run)
    except Failed as error:
        if not args.dry_run:
            try:
                db(env, "POST", "sync_log", [{"changed": 0, "ok": False, "note": str(error)[:200]}])
            except Failed:
                pass
        sys.exit(str(error))


if __name__ == "__main__":
    main()
