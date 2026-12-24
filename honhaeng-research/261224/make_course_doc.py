import json, pathlib
R = pathlib.Path("honhaeng-research/261224")
REG = "공주 청도 삼척 영월 하동 부여 전주 경주 강릉 여수 통영 군산 안동".split()
S = {str(s.get("id")): s for s in json.load(open(R/"support/linked.json"))}
DAYS = {1: "당일", 2: "1박 2일", 3: "2박 3일"}
def cell(v):
    if isinstance(v, list): v = "<br>".join(str(x) for x in v if x)
    return str(v or "").replace("|", "/").replace("\n", " ").replace("\u00b7", ", ")
out = ["# 혼행 코스와 제목 후보", "", "2026-12-24. 13곳, 코스 91개. 승인 전 초안이며 DB에는 넣지 않았다. 코스마다 제목 후보 셋 중 하나를 고른다.",
       "이동 시간은 확인하지 않았다. 장소 설명과 영업시간은 공공데이터(한국관광공사) 기준이다.", "",
       "## 지역 바로가기", "", ", ".join(f"[{g}](#{g})" for g in REG), ""]
for g in REG:
    d = json.load(open(R/f"courses/{g}.json"))
    out += [f"## {g}", ""]
    for n, c in enumerate(d["courses"], 1):
        out += [f"### {g} {n}. {DAYS[c['days']]}: {cell(c['titles'][0]['text'])}", "", cell(c.get("intro")), "",
                "| 제목 후보 | 유형 |", "|---|---|"]
        out += [f"| {i}. **{cell(t['text'])}** | {cell(t.get('type'))} |" for i, t in enumerate(c["titles"], 1)]
        out += ["", "| 날 | 때 | 장소 | 넣은 이유 |", "|---|---|---|---|"]
        for day in c["days_plan"]:
            out += [f"| {day['day']}일 | {cell(s.get('slot'))} | **{cell(s['name'])}** | {cell(s.get('why'))} |" for s in day["stops"]]
        extra = []
        for label, key in (("쉬는 날 주의", "closed_warning"), ("확인 못 함", "unknown")):
            if c.get(key): extra.append(f"- **{label}:** {cell(c[key]).replace('<br>', ' / ')}")
        for sid in c.get("support_ids") or []:
            x = S.get(str(sid))
            if x: extra.append(f"- **지원:** [{cell(x['title'])}]({x.get('url','')}) ({cell(x.get('status'))}, {cell(x.get('verified'))}) {cell(x.get('link',{}).get('screen_line'))}")
        out += [""] + extra + [""]
pathlib.Path("docs/261224_혼행_코스와제목_홍지영.md").write_text("\n".join(out), encoding="utf-8")
print(len(out))
