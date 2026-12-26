/* 코스 썸네일. 그리는 함수, 색 조합, 심볼은 honhaeng-redesign/thumbnail에서 만들 때 가져온다(THUMB) */
const SYMBOL_LABEL = {original:'식사 (원본)', meal:'식사', walk:'걷기', train:'기차', bookshop:'책방', river:'강과 걷기'};
const NO_PHOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"><rect width="4" height="3" fill="#B5B5B2"/></svg>');
const THUMB_FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/Pretendard-Bold.otf';
const svgOf = text => new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
const thumbAssets = {photo: NO_PHOTO, font: THUMB_FONT, surface: svgOf(THUMB.surface), logo: svgOf(THUMB.logo), shapes: svgOf(THUMB.shapes),
  icons: Object.fromEntries(Object.entries(THUMB.icons).map(([k,v]) => [k, svgOf(v)]))};
const photoPlaces = c => [...new Set(c.places.map(x => x.place_id))].filter(id => P[id]?.photo);
function thumbOf(c){
  const t = {title:'', background: PALETTES[0].background, accent: PALETTES[0].accent, symbol:'original', x:0, y:0, scale:1, ...c.thumb};
  const usable = photoPlaces(c);
  if(!usable.includes(t.place_id)) t.place_id = usable[0] || '';
  return t;
}
/* 왼쪽 칸 너비에 맞춰 낱말 단위로 줄을 나눈다 */
const ruler = document.createElement('canvas').getContext('2d');
function wrapTitle(text){
  ruler.font = "700 98px 'Pretendard Variable', Pretendard, sans-serif";
  return text.split('\n').flatMap(line => {
    const out = [''];
    line.split(' ').forEach(word => {
      const last = out[out.length-1], next = last ? last + ' ' + word : word;
      if(!last || ruler.measureText(next).width <= 690) out[out.length-1] = next; else out.push(word);
    });
    return out;
  });
}
function drawThumb(){
  const box = $('#thumb'); if(!box || !draft) return;
  const t = thumbOf(draft), lines = wrapTitle(t.title.trim() || draft.title || '제목 없음');
  const art = createThumbnailSvg({title: lines.slice(0,4), background: t.background, accent: t.accent, symbol: t.symbol, photoPosition: {x:t.x, y:t.y, scale:t.scale}}, thumbAssets);
  if(t.place_id) art.querySelector('image').setAttribute('href', P[t.place_id].photo);
  box.replaceChildren(art);
  $('#thumbNote').textContent = [lines.length > 4 ? '제목이 4줄을 넘어 뒷부분이 잘려요. 썸네일 제목을 짧게 입력해 주세요' : '',
    t.place_id ? `사진: ${P[t.place_id].name}, 한국관광공사 (출처 표시 필요)` : '이 코스의 장소에는 잘라 써도 되는 사진이 없어요'].filter(Boolean).join('\n');
}
function thumbSection(c){
  const t = thumbOf(c), pick = (list, cur) => list.map(([v,l]) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const palette = PALETTES.find(p => p.background === t.background && p.accent === t.accent);
  const range = (key, label, min, max, step) => `<label>${label}<input type="range" data-th="${key}" min="${min}" max="${max}" step="${step}" value="${t[key]}"></label>`;
  return `<section class="thumb">
    <div class="day"><h3>썸네일</h3>${c.thumb ? '' : '<span class="sub">기본 모양</span>'}</div>
    <div class="thumbGrid"><div><div id="thumb"></div><div class="info" id="thumbNote"></div></div>
      <div class="fields">
        <label>제목<textarea data-th="title" rows="2" placeholder="비우면 코스 제목">${esc(t.title)}</textarea></label>
        <label>사진<select data-th="place_id">${photoPlaces(c).length ? pick(photoPlaces(c).map(id => [id, P[id].name]), t.place_id) : '<option value="">쓸 수 있는 사진 없음</option>'}</select></label>
        <label>색 조합<select data-th="palette">${pick([...(palette ? [] : [['','직접 고름']]), ...PALETTES.map(p => [p.id, p.name])], palette?.id || '')}</select></label>
        <label>배경색<input type="color" data-th="background" value="${t.background}"></label>
        <label>글자색<input type="color" data-th="accent" value="${t.accent}"></label>
        <label>심볼<select data-th="symbol">${pick(Object.entries(SYMBOL_LABEL), t.symbol)}</select></label>
        ${range('x','좌우', -400, 400, 10)}${range('y','상하', -300, 300, 10)}${range('scale','확대', 1, 2.5, 0.05)}
      </div>
    </div>
  </section>`;
}
document.addEventListener('input', e => {
  const key = e.target.dataset.th; if(!key || !draft) return;
  const value = e.target.value;
  if(key === 'palette'){
    const p = PALETTES.find(x => x.id === value); if(!p) return;
    draft.thumb = {...thumbOf(draft), background: p.background, accent: p.accent};
    $('[data-th=background]').value = p.background; $('[data-th=accent]').value = p.accent;
  }else draft.thumb = {...thumbOf(draft), [key]: ['x','y','scale'].includes(key) ? +value : value};
  drawThumb(); mark();
});
