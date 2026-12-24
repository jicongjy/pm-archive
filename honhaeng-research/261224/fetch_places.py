"""13개 지역의 후보 장소를 모아 로컬 파일로 저장한다. DB는 읽기만 한다. 다시 돌리면 없는 지역만 받는다."""
import json, pathlib, sys, time, urllib.parse, re
ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "honhaeng-backend"))
import sync_places as s, load_places as load

OUT = ROOT / "honhaeng-research/261224/places_raw"
REGIONS = {"공주": "공주시", "청도": "청도군", "삼척": "삼척시", "영월": "영월군", "하동": "하동군",
           "부여": "부여군", "전주": "전주시", "경주": "경주시", "강릉": "강릉시", "여수": "여수시",
           "통영": "통영시", "군산": "군산시", "안동": "안동시"}
CAP = {"12": 20, "14": 8, "39": 22, "38": 4, "28": 3, "32": 5}
env = s.settings(ROOT / ".env")
had = {}
for places in json.loads(load.DETAILS.read_text(encoding="utf-8"))["regions"].values():
    had.update({p["id"]: p for p in places if p.get("detail")})
fails = 0

def call(op, **kw):
    global fails
    if fails >= 15:
        return None
    try:
        items, _ = s.kto(env, op, **kw)
        fails = 0
        return items[0] if items else {}
    except s.Failed as e:
        fails += 1
        print("  실패", e, flush=True)
        time.sleep(2)
        return None

def clean(v):
    v = re.sub(r"<[^>]+>", "", re.sub(r"<br\s*/?>", "\n", v or ""))
    return s.MAIL.sub("", load.PHONE.sub("", v)).strip() or None

for region, sigun in REGIONS.items():
    target = OUT / f"{region}.json"
    if target.exists():
        continue
    rows, start = [], 0
    while True:
        q = urllib.parse.quote(f"*{sigun}*", safe="*")
        part = s.db(env, "GET", "places?select=id,type_id,name,address,lat,lng,photo_url,photo_license"
                    f"&source_visible=is.true&photo_url=not.is.null&address=like.{q}&order=id&limit=1000&offset={start}", prefer="")
        rows += part
        start += 1000
        if len(part) < 1000:
            break
    picked = []
    for type_id, cap in CAP.items():
        same = [r for r in rows if r["type_id"] == type_id]
        same.sort(key=lambda r: (r["photo_license"] != "Type1", r["id"] not in had, r["id"]))
        picked += same[:cap]
    missing = 0
    for r in picked:
        old = had.get(r["id"])
        if old:
            r.update({k: old.get(k) for k in ("hours", "closed", "parking", "fee", "menu", "menus")})
        else:
            d = s.MAIL and call("detailIntro2", contentId=r["id"], contentTypeId=r["type_id"])
            if d is None:
                missing += 1
            else:
                for col, names in s.DETAIL_FIELDS.items():
                    r[col.replace("_text", "")] = " / ".join(clean(d.get(n)) for n in names if clean(d.get(n))) or None
        c = call("detailCommon2", contentId=r["id"])
        r["overview"] = clean(c.get("overview")) if c else None
    target.write_text(json.dumps({"region": region, "places": picked}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{region}: 사진 있는 곳 {len(rows)}, 후보 {len(picked)}, 자를 수 있는 사진 {sum(r['photo_license']=='Type1' for r in picked)}, "
          f"상세 못 받음 {missing}, 소개 있음 {sum(bool(r['overview']) for r in picked)}", flush=True)
print("끝")
