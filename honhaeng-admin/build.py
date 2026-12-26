#!/usr/bin/env python3
"""코스 초안 문서와 장소 자료를 읽어 운영자 화면(HTML 한 장)을 만든다.
  python3 honhaeng-admin/build.py
썸네일 그리기는 honhaeng-redesign/thumbnail(다른 저장소, 코덱스가 관리)에서 읽어 온다.
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOC = ROOT / "docs/261224_혼행_코스와제목_홍지영.md"
RAW = ROOT / "honhaeng-research/261224/places_raw"
OUT = ROOT / "docs/261224_혼행_운영자화면_홍지영.html"
# 이 저장소 안이나 옆에 받아 둔 honhaeng-helper에서 찾는다
THUMB = next((d for d in (ROOT / "honhaeng-redesign/thumbnail", ROOT.parent / "honhaeng-helper/thumbnail") if d.is_dir()), ROOT / "honhaeng-redesign/thumbnail")
KIND = {"12": "볼거리", "14": "문화시설", "15": "축제", "25": "길", "28": "레포츠", "32": "숙소", "38": "가게", "39": "음식점"}
WHEN = {"아침": 480, "오전": 600, "점심": 720, "오후": 840, "저녁": 1080, "밤": 1200}
PHONE = re.compile(r"(?<![\d.])0\d{1,2}[- )]\d{3,4}[- ]\d{4}(?!\d)")


def clean(text):
    return PHONE.sub("", re.sub(r"<[^>]+>", " ", text or "")).replace("\u00b7", ", ").strip()


def key(name):
    """초안 문서는 가운데 점을 쉼표나 마침표로 적었다. 기호와 빈칸을 빼고 맞춘다."""
    return re.sub(r"[\u00b7.,\s]", "", name)


ALIAS = {"장호해변과 장호항": "장호해변\u00b7장호항"}
# 장소 원자료와 썸네일 폴더는 깃허브에 없다. 새로 받은 곳에서는 이미 만든 화면의 것을 다시 쓴다
HAS_RAW, HAS_THUMB = RAW.is_dir(), THUMB.is_dir()

places, by_name = {}, {}
if not HAS_RAW:  # 코스와 지원 안내 문서의 변경은 이 자료로도 반영된다. 새 장소만 못 넣는다
    old = OUT.read_text(encoding="utf-8")
    start = old.index("const SEED = ") + len("const SEED = ")
    places = json.loads(old[start:old.index(";\n", start)])["places"]
    for pid, p in places.items():
        by_name.setdefault((p["region"], key(p["name"])), pid)
for f in sorted(RAW.glob("*.json")):
    d = json.loads(f.read_text(encoding="utf-8"))
    region = d["region"] if isinstance(d["region"], str) else f.stem
    for p in d["places"]:
        pid = str(p["id"])
        places[pid] = {"region": f.stem, "name": p["name"], "kind": KIND.get(str(p["type_id"]), ""),
                       "lat": float(p["lat"]) if p.get("lat") else None, "lng": float(p["lng"]) if p.get("lng") else None,
                       "hours": clean(p.get("hours")), "closed": clean(p.get("closed"))}
        # 썸네일은 잘라 쓰므로 변경이 허용된 1유형 사진만 넘긴다
        if p.get("photo_license") == "Type1" and p.get("photo_url"):
            places[pid]["photo"] = p["photo_url"]
        by_name.setdefault((f.stem, key(p["name"])), pid)

courses, missing, region = [], [], None
blocks = re.split(r"^(## .+|### .+)$", DOC.read_text(encoding="utf-8"), flags=re.M)
for head, body in zip(blocks[1::2], blocks[2::2]):
    if head.startswith("## "):
        region = head[3:].strip()
        continue
    m = re.match(r"### (\S+) (\d+)\. (당일|1박 2일|2박 3일): (.+)", head)
    if not m:
        continue
    titles = re.findall(r"^\| \d\. \*\*(.+?)\*\* \|", body, flags=re.M)
    intro = next((l for l in body.strip().split("\n") if l and not l.startswith(("|", "-", "#"))), "")
    items, lost = [], []
    for day, when, name, tip in re.findall(r"^\| (\d)일 \| (.+?) \| \*\*(.+?)\*\* \| (.*?) \|$", body, flags=re.M):
        pid = by_name.get((region, key(ALIAS.get(name.strip(), name))))
        if not pid:
            lost.append(name)
            continue
        tip = re.sub(r"\s*앞 장소에서 직선거리 [\d.]+km(예요)?\.?", "", tip).strip()
        items.append({"place_id": pid, "day": int(day), "start_min": WHEN.get(when.strip()), "tip": clean(tip)})
    if lost:
        missing.append((head[4:], lost))
    note = re.search(r"\*\*쉬는 날 주의:\*\*\s*(.+)", body)
    courses.append({"id": f"c-{len(courses) + 1}", "region": region, "number": int(m[2]),
                    "days": {"당일": 1, "1박 2일": 2, "2박 3일": 3}[m[3]], "title": titles[0] if titles else m[4],
                    "titles": titles, "intro": clean(intro), "note": clean(note[1]) if note else "",
                    "places": items, "hidden": True, "updated_at": 1})

# 지원 안내: 지원정책 문서 1번 표
guides = []
section = (ROOT / "docs/261224_혼행_지원정책_홍지영.md").read_text(encoding="utf-8").split("## 1. ")[1].split("\n## ")[0]
for name, regions, _, line, end in re.findall(r"^\| \*\*(.+?)\*\* \| (.*?) \| (.*?) \| (.*?) \| (.*?) \|$", section, flags=re.M):
    day = re.search(r"\d{4}-\d{2}-\d{2}", end)
    guides.append({"id": f"g{len(guides) + 1}", "title": name, "regions": [r.strip() for r in regions.split(",") if r.strip() in {c["region"] for c in courses}],
                   "body": clean(line), "link": "", "checked_on": "2026-12-24", "ends_on": day[0] if day else "", "hidden": False})

data = PHONE.sub("", json.dumps({"places": places, "courses": courses, "guides": guides}, ensure_ascii=False, separators=(",", ":"))).replace("<", "\\u003c").replace("\u00b7", ", ")

def previous_thumbnail():
    """이미 만든 화면에서 썸네일 그리기 부분을 꺼낸다."""
    old = OUT.read_text(encoding="utf-8")
    return old[old.index("const createThumbnailSvg"):old.index("/* 코스 썸네일")]


PALETTES_SET = [
    ("gongju", "연두와 갈색", "#a14d29", "#bdfd94"),
    ("sky-red", "하늘과 빨강", "#e22028", "#9bccd0"),
    ("orange-mint", "주황과 민트", "#b2d9b9", "#ff6a3d"),
    ("pink-gray", "분홍과 회색", "#788388", "#ff6e85"),
]


def thumbnail_code():
    """렌더러에서 파일을 불러오는 부분은 빼고, 그리는 부분만 가져온다."""
    js = (THUMB / "renderer.js").read_text(encoding="utf-8")
    head = js[:js.index("async function checkedFetch")]
    draw = js[js.index("function addPaths"):]
    # 색 조합은 사용자가 정한 4쌍이다(2026-12-27). 첫 번째가 기본. background는 오른쪽 면, accent는 글자와 덩어리
    palettes = "const PALETTES = " + json.dumps([dict(zip(("id", "name", "background", "accent"), p)) for p in PALETTES_SET], ensure_ascii=False) + ";\n"
    read = lambda p: (THUMB / "assets" / p).read_text(encoding="utf-8")
    assets = {"surface": read("graphics/original-surface.svg"), "logo": read("graphics/brand-mark.svg"), "shapes": read("graphics/organic-shapes.svg"),
              "icons": {n: read(f"symbols/{n}.svg") for n in ["meal", "walk", "train", "bookshop", "river"]}}
    body = (head + draw).replace("export function", "function")
    return (f"const createThumbnailSvg = (() => {{\n{body}\nreturn createThumbnailSvg;\n}})();\n{palettes}\n"
            f"const THUMB = {json.dumps(assets, ensure_ascii=False).replace('<', chr(92) + 'u003c')};\n")


code = thumbnail_code() if HAS_THUMB else previous_thumbnail()
code += (ROOT / "honhaeng-admin/thumb.js").read_text(encoding="utf-8")

html = (ROOT / "honhaeng-admin/template.html").read_text(encoding="utf-8").replace("/*DATA*/null", data).replace("/*THUMB*/", code).replace("/*MORE*/", (ROOT / "honhaeng-admin/more.js").read_text(encoding="utf-8"))
assert "\u00b7" not in html and not PHONE.search(html)
OUT.write_text(html, encoding="utf-8")
print(f"코스 {len(courses)}개, 장소 {len(places)}곳, {OUT.stat().st_size // 1024}KB")
print(f"지원 안내 {len(guides)}개")
print("장소를 못 찾은 코스:", missing or "없음")
if not HAS_RAW:
    print("장소 원자료가 없어 장소 정보는 이전 화면의 것을 썼음")
if not HAS_THUMB:
    print("썸네일 폴더가 없어 썸네일 그리기는 이전 화면의 것을 썼음")
