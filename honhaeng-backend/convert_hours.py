#!/usr/bin/env python3
"""공공데이터의 영업시간 글을 요일별 여는 시간(opening_hours)으로 바꿔 본다.

DB에는 아무것도 넣지 않는다. 뜻이 하나로 읽히는 글만 바꾸고, 나머지는 이유를 남긴다.
  python3 honhaeng-backend/convert_hours.py              # 오늘 기준 결과 요약(JSON)
  python3 honhaeng-backend/convert_hours.py --date 2026-07-01
  python3 honhaeng-backend/convert_hours.py --test       # 해석 규칙 시험
철에 따라 시간이 다른 곳은 그날이 속한 달의 값만 쓴다. 따라서 넣기로 하면 매일 다시 바꿔야 한다.
"""
import collections, datetime, json, pathlib, re, sys

RAW = pathlib.Path(__file__).resolve().parent.parent / "honhaeng-research/261224/places_raw"
RANGE = r"(\d{1,2}):(\d{2})\s*[~∼\-–]\s*(익일\s*)?(\d{1,2}):(\d{2})"
BREAK = r"(?:준비\s*시간|휴게\s*시간|브레이크\s*타임|쉬는\s*시간)\s*[:：]?\s*"
MONTHS = r"(\d{1,2})\s*월?\s*[~∼\-–]\s*(?:익년\s*)?(\d{1,2})\s*월"
WEEK = "일월화수목금토"


def minutes(m):
    a, b, nextday, c, d = m
    s, e = int(a) * 60 + int(b), int(c) * 60 + int(d)
    if nextday or e <= s:
        e += 1440
    if s > 1440 or e > 2880 or int(b) > 59 or int(d) > 59:
        raise ValueError("시각이 이상함")
    return s, e


def pick_season(text, month):
    """'동절기(11월~2월) ...'처럼 달 범위가 붙은 구간이 있으면 그 달의 구간만 남긴다."""
    marks = list(re.finditer(r"[\[\(]?\s*(?:(?:하절기|동절기|성수기|비수기|하계|동계)\s*)?[\[\(]?\s*" + MONTHS + r"\s*[\]\)]*", text))
    if not marks:
        if re.search(r"하절기|동절기|성수기|비수기|하계|동계", text):
            raise ValueError("철마다 다른데 달이 안 적힘")
        return text
    if len(marks) < 2:
        raise ValueError("달 범위가 하나뿐이라 나머지 달을 모름")
    hit = []
    for i, m in enumerate(marks):
        a, b = int(m[1]), int(m[2])
        if (a <= month <= b) if a <= b else (month >= a or month <= b):
            hit.append(text[m.end():marks[i + 1].start() if i + 1 < len(marks) else len(text)])
    if len(hit) != 1:
        raise ValueError("이 달의 구간을 하나로 못 고름")
    return hit[0]


def day_hours(text, month):
    """하루의 (여는 분, 닫는 분) 목록."""
    t = text.replace("～", "~").replace("：", ":").replace("<br>", " ").replace("\n", " ")
    if re.search(r"상이|별로|별\s*상이|다름|변동|예약제|예약 손님", t):
        raise ValueError("곳이나 때에 따라 다름")
    # ※ 뒤는 덧붙인 말이지만, 거기 적힌 쉬는 시간은 살린다
    main, _, note = t.partition("※")
    if re.search(RANGE, main) or "상시" in main:
        kept = [m.group(0) for m in re.finditer(BREAK + RANGE, note)]
        if re.search(RANGE, note) and not kept:
            if re.search(r"평일|주말|[월화수목금토일]요일", note):
                raise ValueError("요일마다 다름")
        t = main + " " + " ".join(kept)
    if re.search(r"상시\s*(개방|이용)|24시간", t) and not re.search(RANGE, t):
        if re.search(r"\[|박물관|전시|관람", t):
            raise ValueError("안에 시간이 다른 시설이 섞임")
        return [(0, 1440)]
    t = pick_season(t, month)
    # 마지막 주문, 입장 마감, 매표 마감은 닫는 시각이 아니다
    t = re.sub(r"\([^)]*(마감|주문|접수|발권|입장|L\.?O)[^)]*\)", " ", t)
    t = re.sub(r"(점심|저녁)?\s*(마지막\s*주문|라스트\s*오더|입장\s*마감|매표\s*마감|발권\s*마감|주문\s*마감)\s*(시간)?\s*[:：]?\s*\d{1,2}:\d{2}(까지)?", " ", t)
    if re.search(r"평일|주말|공휴일|[월화수목금토일]요일", t):
        raise ValueError("요일마다 다름")
    breaks = [minutes(m) for m in re.findall(BREAK + RANGE, t)]
    t = re.sub(BREAK + RANGE, " ", t)
    spans = [minutes(m) for m in re.findall(RANGE, t)]
    if not spans:
        raise ValueError("시각 범위가 없음")
    if len(spans) != 1:
        raise ValueError("시각 범위가 여럿이라 무엇인지 모름")
    if re.search(r"\[", t):
        raise ValueError("시설이나 구역이 나뉘어 있음")
    out, (start, end) = [], spans[0]
    for a, b in sorted(breaks):
        if not (start < a < b < end):
            raise ValueError("쉬는 시간이 여는 시간 밖")
        out.append((start, a))
        start = b
    return out + [(start, end)]


def closed_weekdays(text):
    """매주 쉬는 요일. 달마다 쉬는 곳은 요일 칸으로 적을 수 없어 거절한다."""
    t = (text or "").strip()
    if not t:
        return set(), True
    t = re.split(r"[※*]", re.sub(r"\([^)]*\)", " ", t))[0]
    if re.search(r"매월|매달|첫째|첫\s*번째|둘째|두\s*번째|두번째|셋째|넷째|네번째|번째|격주|(?<!매)주 [월화수목금토일]요일", t):
        raise ValueError("달마다 쉬는 날이 있음")
    if re.search(r"동절기|하절기|성수기|\d\s*월\s*[~∼]|부정기|임시|변동|상이", t):
        raise ValueError("쉬는 날이 때에 따라 다름")
    found = set()
    for chain in re.findall(r"(?:[월화수목금토일](?:요일)?\s*[,/~∼및과와 ]\s*)*[월화수목금토일]요일", t):
        if re.search(r"[~∼]", chain):
            a, b = [c for c in chain.replace("요일", "") if c in WEEK][:2]
            i = WEEK.index(a)
            while True:
                found.add(WEEK[i % 7])
                if WEEK[i % 7] == b:
                    break
                i += 1
        else:
            found |= set(chain.replace("요일", "")) & set(WEEK)
    # 요일도 '무휴'도 명절도 아닌 글은 쉬는 날을 모르는 것으로 친다
    unknown = not found and not re.search(r"무휴|설|추석|1월\s*1일|공휴일|없음", t)
    return {WEEK.index(c) for c in found}, unknown


def convert(hours, closed, today):
    if not hours:
        raise ValueError("영업시간 글이 없음")
    spans = day_hours(hours, today.month)
    off, unknown = closed_weekdays(closed)
    rows = [(d, a, b) for d in range(7) if d not in off for a, b in spans]
    if not rows:
        raise ValueError("모든 요일이 쉬는 날로 읽힘")
    return rows, unknown


def test():
    d = datetime.date(2026, 12, 24)
    def spans(h, c="연중무휴"):
        return convert(h, c, d)[0]
    assert spans("10:00~22:00")[0] == (0, 600, 1320) and len(spans("10:00~22:00")) == 7
    assert spans("상시 개방")[0] == (0, 0, 1440)
    assert spans("- 10:30~20:30- 준비시간 14:30~17:00- 마지막 주문 20:00")[:2] == [(0, 630, 870), (0, 1020, 1230)]
    assert spans("09:00~18:00 (매표 마감 17:30)")[0] == (0, 540, 1080)
    assert spans("- 하절기(4월~9월) 09:00~18:00- 동절기(10월~3월) 09:00~17:00")[0] == (0, 540, 1020)
    assert spans("[3월~10월] 09:00~19:00[11월~2월] 09:00~18:00 (입장 마감 17:00)")[0] == (0, 540, 1080)
    assert {r[0] for r in spans("10:00~18:00", "매주 월요일 / 설, 추석 당일")} == {0, 2, 3, 4, 5, 6}
    assert {r[0] for r in spans("10:00~18:00", "매주 월요일~화요일")} == {0, 3, 4, 5, 6}
    assert spans("18:00~02:00")[0] == (0, 1080, 1560)
    for h, c in [("[평일] 10:00~20:00 [토요일] 10:00~21:00", ""), ("공연별로 상이함", ""), ("10:00~18:00", "매월 첫째, 셋째 일요일"),
                 ("화요일~일요일 09:00~17:30", ""), ("[정림사지 5층석탑]- 상시 개방 [박물관]- 09:00~18:00", ""), ("11:00~14:00, 17:00~20:00", "")]:
        try:
            convert(h, c, d)
        except ValueError:
            continue
        raise AssertionError(("바꾸면 안 되는 글을 바꿈", h, c))
    assert spans("09:00~17:30※ 휴게시간 11:50~13:00") [:2] == [(0, 540, 710), (0, 780, 1050)]
    assert convert("10:00~19:00", "인스타그램 공지", d)[1] is True
    for h in ("08:30~21:30※ 점포 별로 상이함",):
        try:
            spans(h)
        except ValueError:
            pass
        else:
            raise AssertionError(h)
    print("시험 통과")


def main():
    if "--test" in sys.argv:
        return test()
    today = datetime.date.fromisoformat(sys.argv[sys.argv.index("--date") + 1]) if "--date" in sys.argv else datetime.date.today()
    done, failed = [], []
    for path in sorted(RAW.glob("*.json")):
        for p in json.loads(path.read_text(encoding="utf-8"))["places"]:
            item = {"region": path.stem, "id": str(p["id"]), "name": p["name"], "hours": p.get("hours"), "closed": p.get("closed")}
            try:
                rows, unknown = convert(p.get("hours"), p.get("closed"), today)
                done.append({**item, "rows": rows, "closed_unknown": unknown})
            except ValueError as e:
                failed.append({**item, "why": str(e) if str(e).isprintable() else "해석 실패"})
    print(json.dumps({"date": today.isoformat(), "done": done, "failed": failed}, ensure_ascii=False))


if __name__ == "__main__":
    main()
