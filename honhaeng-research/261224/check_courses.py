#!/usr/bin/env python3
"""코스 초안을 제작 규칙 4절과 대조한다. 읽기만 하고, 결과를 화면에 JSON으로 낸다."""
import json, math, pathlib, re

R = pathlib.Path(__file__).parent
DAYS = "월화수목금토일"


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def km(a, b):
    p1, p2 = math.radians(a[0]), math.radians(b[0])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[1] - a[1]) / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def cross(a, b, c, d):
    def side(p, q, r):
        return (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1])
    return side(a, b, c) * side(a, b, d) < 0 and side(c, d, a) * side(c, d, b) < 0


MONTHLY = r"매월|매달|첫째|첫 번째|둘째|두번째|두 번째|셋째|넷째|네번째|번째|격주|(?<!매)주 [월화수목금토일]요일"


def closed_days(text):
    """매주 쉬는 요일만 뽑는다. 달마다 쉬는 곳과 철마다 다른 곳은 monthly로 따로 본다."""
    t = re.sub(r"\([^)]*\)", "", re.split(r"[※*]", text or "")[0])
    if re.search(MONTHLY, t) or "동절기" in t or re.search(r"\d월", t) and "~" in t:
        return set()
    return weekdays(t)


def weekdays(t):
    out = set()
    for chain in re.findall(r"(?:[월화수목금토일](?:요일)?\s*[,/~·및과와 ]\s*)*[월화수목금토일]요일", t):
        out |= set(chain.replace("요일", "")) & set(DAYS)
    return out


def irregular(text):
    t = re.split(r"[※*]", text or "")[0]
    return bool(re.search(MONTHLY, t) or "동절기" in t or re.search(r"\d월[~∼]", t))


def ranges(text):
    out = []
    for a, b, c, d in re.findall(r"(\d{1,2}):(\d{2})\s*[~\-∼]\s*(?:익일\s*)?(\d{1,2}):(\d{2})", text or ""):
        s, e = int(a) * 60 + int(b), int(c) * 60 + int(d)
        out.append((s, e + 1440 if e <= s else e))
    return out


support = {x["id"]: x for x in load(R / "support/linked.json")}
found, titles, total = [], {}, 0


def add(level, course, day, what):
    found.append({"level": level, "course": course, "day": day, "what": what})


for path in sorted((R / "courses").glob("*.json")):
    region = path.stem
    places = {str(p["id"]): p for p in load(R / f"places/{region}.json")["places"]}
    raw = {str(p["id"]): p for p in load(R / f"places_raw/{region}.json")["places"]}
    for n, c in enumerate(load(path)["courses"], 1):
        total += 1
        name = f"{region} {n}"
        seen, shut = [], {}
        for t in c["titles"]:
            titles.setdefault(t["text"], []).append(name)
        for d in c["days_plan"]:
            day, stops = d["day"], d["stops"]
            last_day = c["days"] > 1 and day == c["days"]
            count = [s for s in stops if places.get(str(s["place_id"]), {}).get("kind") != "머물 곳"]
            if not (2 if last_day else 3) <= len(count) <= 5:
                add("규칙", name, day, f"장소 수 {len(count)}곳")
            slots = [s.get("slot") for s in stops]
            if "점심" not in slots:
                add("규칙", name, day, "점심 자리가 없음")
            if c["days"] > 1 and day < c["days"] and "저녁" not in slots:
                add("규칙", name, day, "저녁 자리가 없음")
            points, kinds = [], []
            for i, s in enumerate(stops):
                pid = str(s["place_id"])
                p, r = places.get(pid), raw.get(pid)
                if not p or not r:
                    add("오류", name, day, f"장소 자료에 없는 곳: {s.get('name')}")
                    continue
                seen.append(pid)
                if p.get("kind") != "머물 곳":
                    for w in closed_days(p.get("closed")):
                        shut.setdefault(w, []).append(p["name"])
                meal = s.get("slot") in ("점심", "저녁")
                if irregular(p.get("closed")) and not any(w in (c.get("closed_warning") or "") for w in re.split(r"[ ()\[\]]+", p["name"]) if len(w) >= 3 and w != region):
                    add("확인", name, day, f"달마다나 철마다 쉬는데 코스 안내에 이름이 없음: {p['name']} ({p['closed'][:50]})")
                if meal or (i == len(stops) - 1 and p.get("kind") != "머물 곳"):
                    where = "식사 자리" if meal else "그날 마지막 장소"
                    if not p.get("hours"):
                        add("규칙", name, day, f"영업시간을 모르는 곳이 {where}: {p['name']}")
                    if meal and not p.get("closed"):
                        add("규칙", name, day, f"쉬는 날을 모르는 곳이 식사 자리: {p['name']}")
                rs = ranges(p.get("hours"))
                if meal and p.get("hours") and not rs:
                    add("확인", name, day, f"영업시간 글을 자동으로 못 읽음: {p['name']} ({p['hours'][:40]})")
                if meal and rs:
                    lo, hi = (690, 810) if s["slot"] == "점심" else (1050, 1170)
                    if not any(a < hi and b >= lo + 60 for a, b in rs):
                        add("확인", name, day, f"{s['slot']} 시간에 안 열 수 있음: {p['name']} ({p['hours'][:60]})")
                if r.get("lat") and r.get("lng"):
                    points.append((float(r["lat"]), float(r["lng"]), p["name"], p.get("kind")))
                kinds.append(p.get("kind"))
            for a, b in zip(points, points[1:]):
                dist = km(a, b)
                if dist > 1.5 and "머물 곳" not in (a[3], b[3]):
                    add("거리", name, day, f"직선거리 {dist:.1f}km: {a[2]} → {b[2]}")
            segs = list(zip(points, points[1:]))
            if any(cross(*segs[i], *segs[j]) for i in range(len(segs)) for j in range(i + 2, len(segs))):
                add("확인", name, day, "순서대로 이으면 길이 엇갈림")
            if any(kinds[i] == kinds[i + 1] == kinds[i + 2] for i in range(len(kinds) - 2)):
                add("규칙", name, day, "같은 분류가 세 곳 연달아 있음")
        for pid in sorted({x for x in seen if seen.count(x) > 1}):
            if places[pid].get("kind") != "머물 곳":
                add("확인", name, 0, f"같은 곳이 두 번: {places[pid]['name']}")
        warn = c.get("closed_warning") or ""
        said = weekdays(warn)
        missing = [w for w in DAYS if w in shut and w not in said]
        if missing:
            add("오류", name, 0, "쉬는 날 안내에 빠짐: " + ", ".join(f"{w}요일({', '.join(shut[w])})" for w in missing))
        cover = places.get(str(c.get("cover_place_id")))
        if not cover or not cover.get("photo_url") or not cover.get("can_crop"):
            add("확인", name, 0, "표지 사진이 없거나 자를 수 없는 사진")
        for sid in c.get("support_ids") or []:
            if sid not in support:
                add("오류", name, 0, f"없는 지원 정책 연결: {sid}")

for text, who in titles.items():
    if len(who) > 1:
        add("확인", ", ".join(who), 0, f"제목이 겹침: {text}")

print(json.dumps({"courses": total, "found": found}, ensure_ascii=False))
