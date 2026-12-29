"""DB의 장소를 data.js로 만든다. 공개 키만 쓰고 읽기만 한다. 실행: python3 tools/build_data.py"""
import re,json,urllib.request,os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cfg=open(f'{ROOT}/config.js').read()
url=re.search(r'"?url"?:\s*"([^"]+)"',cfg).group(1).rstrip('/'); key=re.search(r'"?key"?:\s*"([^"]+)"',cfg).group(1)
HD={'apikey':key}
if key.startswith('eyJ'): HD['Authorization']='Bearer '+key
REGIONS=[('공주','44','150'),('청도','47','820'),('삼척','51','230'),('영월','51','750'),('하동','48','850')]
PHONE=re.compile(r'(\+?82[-\s]?)?\(?0\d{1,2}\)?[-\s.]?\d{3,4}[-\s.]?\d{4}|1\d{3}[-\s]?\d{4}|[\w.+-]+@[\w-]+\.[\w.]+')
def clean(t):
    if not t: return ''
    t=re.sub(r'<br\s*/?>','\n',t); t=PHONE.sub('',t)
    return re.sub(r'[ \t]+',' ',t).replace('·',', ').strip()
def fetch(q):
    return json.load(urllib.request.urlopen(urllib.request.Request(url+'/rest/v1/places?'+q,headers=HD),timeout=60))
def category(r):
    t=r['type_id']; n=r['name']; m=(r['menu_text'] or '')+' '+n
    if t=='39':
        if re.search('떡|빵|베이커리|모찌|제과|도넛|호두',n+' '+(r['menu_text'] or '')): return '간식'
        if re.search('카페|홍차|전통차|커피|라떼|아메리카노|에스프레소|찻|다방|드립|에이드',m): return '카페'
        return '음식점'
    if t=='38': return '시장' if '시장' in n else '소품'
    if t=='15': return '축제'
    if t=='28': return '레저'
    if re.search('책방|서점',n): return '책방'
    if t=='14': return '전시'
    if re.search(r'유적|산성|왕릉|서원|향교|당간|[가-힣]사($|\()|석탑|불상|여래|비각|사적|고택|성지|왕후|장릉|읍성',n): return '유적'
    return '산책'
TIME=r'(\d{1,2}):(\d{2})\s*[~\-]\s*(\d{1,2}):(\d{2})'
def rng(m):
    a,b,c,d=map(int,m); o=a+b/60; e=c+d/60
    if e<=o: e=min(24,e+24) if e<=6 else None
    return None if e is None or o>=24 else [round(o,4),round(min(e,24),4)]
def week_of(t):
    """한 계절의 영업 글에서 요일별 [여는, 닫는]을 뽑는다. 확실하지 않으면 None. 0=일요일"""
    t=re.sub(r'\([^)]*\)','',t); t=re.sub(r'(준비\s?시간|브레이크\s?타임|휴게\s?시간|점심\s?시간|마지막 주문|라스트\s?오더|입장\s?마감|매표\s?마감)[^\n\-\[]*(-?\s*\d{1,2}:\d{2})?(\s*[~\-]\s*\d{1,2}:\d{2})?(\s*/\s*[^\n\[]*)?','',t)
    t=t.split('※')[0].strip()
    if re.search(r'상시|제한\s?없|24시간',t) and not re.search(TIME,t): return [[0,24]]*7
    found=[rng(x) for x in re.findall(TIME,t)]
    if any(x is None for x in found) or not found: return None
    if len(set(map(tuple,found)))==1:
        if re.search('입실|퇴실|미사|회차',t): return None
        return [found[0]]*7
    wk=re.search(r'평일[^\d\[]*'+TIME,t); we=re.search(r'주말[^\d\[]*'+TIME,t)
    if wk and we and len(found)==2:
        a,b=rng(wk.groups()),rng(we.groups()); return [b,a,a,a,a,a,b]
    return None
def hours(r):
    t=clean(r['hours_text'])
    s=re.search(r'하절기[^\d]*(\(?[^)\]]*\)?)?',t); w=re.search(r'동절기',t)
    if s and w:
        a,b=(t[s.start():w.start()],t[w.start():]) if s.start()<w.start() else (t[s.start():],t[w.start():s.start()])
        strip=lambda x:re.sub(r'\d{1,2}월\s*~\s*\d{1,2}월','',x)
        su,wi=week_of(strip(a)),week_of(strip(b))
        return {'s':su,'w':wi} if su and wi else None
    wk=week_of(t)
    return {'s':wk,'w':wk} if wk else None
def cut(t,n):
    """길면 낱말 중간에서 끊지 않고 '…'를 붙인다"""
    return t if len(t)<=n else t[:n].rsplit(' ',1)[0]+' …'
def closed_days(c):
    """'매주' 뒤에 이어지는 요일을 모두 읽는다. 매월 첫째 주 같은 달 단위 휴무는 읽지 않는다."""
    days='일월화수목금토'; out=set(); c=c or ''
    D=r'[일월화수목금토](?:요일)?(?![가-힣])|[일월화수목금토]요일'
    SEP=r'\s*(?:[,~\-/.ㆍ]|및|과|와|\s)\s*'
    heads=[m.end() for m in re.finditer(r'매주\s*',c)]
    if re.match(r'\s*(?:[일월화수목금토](?:요일)?\s*[,~\-/.ㆍ]\s*)+[일월화수목금토](?:요일)?',c): heads.append(0)
    for h in heads:
        m=re.match(rf'\s*((?:(?:{D})(?:{SEP})?)+)',c[h:])
        if not m: continue
        g=m.group(1).replace('요일','')
        for a,b in re.findall(r'([일월화수목금토])\s*[~\-]\s*([일월화수목금토])',g):
            x,y=days.index(a),days.index(b)
            while True:
                out.add(x)
                if x==y: break
                x=(x+1)%7
        out.update(days.index(x) for x in g if x in days)
    if re.search(r'매주\s*주말',c): out.update([0,6])
    return sorted(out)
def main():
    rows=[]
    for name,reg,sig in REGIONS:
        off=0
        while True:
            got=fetch(f'select=*&region_code=eq.{reg}&signgu_code=eq.{sig}&hours_text=not.is.null&source_visible=is.true&order=id&limit=500&offset={off}')
            for r in got: r['_region']=name
            rows+=got; off+=500
            if len(got)<500: break
    out=[]
    for r in rows:
        if r.get('hidden') or not r.get('lat'): continue
        if re.search('하이마트|베스트샵|삼성스토어|디지털프라자',r['name']): continue
        if r['name']=='비치조각공원': continue  # 2025.12부터 그 자리가 공사 중(2027.2 준공 목표)
        lic=r['photo_license'] if r.get('photo_url') and r.get('photo_license') in ('Type1','Type3') else ''
        out.append({'id':r['id'],'name':clean(r['name']),'cat':category(r),'region':r['_region'],
          'lat':round(r['lat'],6),'lng':round(r['lng'],6),'addr':clean(r['address']),'hs':hours(r),'rest':closed_days(r['closed_text']),
          'ht':clean(r['hours_text']),'ct':clean(r['closed_text']),'menu':clean(r['menu_text'])[:60],'fee':cut(clean(r['fee_text']),300),
          'park':cut(clean(r['parking_text']),200),'photo':r['photo_url'].replace('http:','https:') if lic else '','lic':lic[-1:]})
    with open(f'{ROOT}/data.js','w') as f:
        f.write('// tools/build_data.py가 만든 파일. 손으로 고치지 않는다. 출처: 한국관광공사 관광정보\nwindow.HH_PLACES='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
    k=sum(1 for x in out if x['hs']); print('places',len(out),'hours parsed',k,'Type1',sum(x['lic']=='1' for x in out),'Type3',sum(x['lic']=='3' for x in out))
if __name__=='__main__': main()
