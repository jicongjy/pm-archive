/* 코스 썸네일. 그리는 함수, 색 조합, 심볼은 honhaeng-redesign/thumbnail에서 만들 때 가져온다(THUMB) */
const SYMBOL_LABEL = {original:'식사 (원본)', meal:'식사', walk:'걷기', train:'기차', bookshop:'책방', river:'강과 걷기'};
const NO_PHOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"><rect width="4" height="3" fill="#B5B5B2"/></svg>');
const THUMB_FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/packages/pretendard/dist/public/static/Pretendard-Bold.otf';
const svgOf = text => new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
const thumbAssets = {photo: NO_PHOTO, font: THUMB_FONT, surface: svgOf(THUMB.surface), logo: svgOf(THUMB.logo), shapes: svgOf(THUMB.shapes),
  icons: Object.fromEntries(Object.entries(THUMB.icons).map(([k,v]) => [k, svgOf(v)]))};
const photoPlaces = c => [...new Set(c.places.map(x => x.place_id))].filter(id => P[id]?.photo);
function thumbOf(c){
  const t = {title:'', background: palettes()[0].background, accent: palettes()[0].accent, symbol:'original', x:0, y:0, scale:1, ...c.thumb};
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
  const range = (key, label, min, max, step) => `<label>${label}<input type="range" data-th="${key}" min="${min}" max="${max}" step="${step}" value="${t[key]}"></label>`;
  return `<section class="thumb">
    <div class="day"><h3>썸네일</h3>${c.thumb ? '' : '<span class="sub">기본 모양</span>'}</div>
    <div class="thumbGrid"><div><div id="thumb"></div><div class="info" id="thumbNote"></div></div>
      <div class="fields">
        <label>제목<textarea data-th="title" rows="2" placeholder="비우면 코스 제목">${esc(t.title)}</textarea></label>
        <label>사진<select data-th="place_id">${photoPlaces(c).length ? pick(photoPlaces(c).map(id => [id, P[id].name]), t.place_id) : '<option value="">쓸 수 있는 사진 없음</option>'}</select></label>
        <div class="label"><span>색 조합</span>${paletteButtons(t)}</div>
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
  draft.thumb = {...thumbOf(draft), [key]: ['x','y','scale'].includes(key) ? +value : value};
  drawThumb(); markSwatch(); mark();
});

/* 색 조합. 맨 위 조합이 기본이고, 썸네일을 고치지 않은 코스는 기본을 따른다 */
const palettes = () => store.read().palettes;
const sameColor = (a, b) => a.background === b.background && a.accent === b.accent;
const usingPalette = p => store.courses().filter(c => c.thumb && sameColor(c.thumb, p));
const swatch = p => `<i style="background:${p.background}"></i><i style="background:${p.accent}"></i>`;
function markSwatch(){
  const t = thumbOf(draft), list = palettes();
  document.querySelectorAll('[data-pal]').forEach(b => b.classList.toggle('on', sameColor(list.find(p => p.id === b.dataset.pal), t)));
}
function paletteButtons(t){
  return `<div class="swatches">${palettes().map(p => `<button data-pal="${p.id}" class="${sameColor(p, t) ? 'on' : ''}">${swatch(p)}${esc(p.name)}</button>`).join('')}<button data-palsave>지금 색을 새 조합으로 저장</button></div>`;
}
function sample(p){
  const c = store.courses()[0], t = thumbOf(c);
  const art = createThumbnailSvg({title: wrapTitle(c.title).slice(0,4), background: p.background, accent: p.accent}, thumbAssets);
  if(t.place_id) art.querySelector('image').setAttribute('href', P[t.place_id].photo);
  return art;
}
function renderPalettes(){
  const list = palettes();
  $('#view').innerHTML = `<div class="filters"><h2>썸네일 색</h2><button class="main end" data-palact="add">조합 추가</button></div>
    <div class="sub">맨 위가 기본 색이에요. 썸네일을 따로 고치지 않은 코스는 기본 색을 따라요.</div>
    <div class="scroll"><table><thead><tr><th>미리보기</th><th>이름</th><th>배경색</th><th>글자색</th><th>고른 코스</th><th></th></tr></thead><tbody>${list.map((p,i) => `<tr>
      <td><div class="mini" id="mini-${p.id}"></div></td>
      <td class="pname"><input id="pn-${p.id}" value="${esc(p.name)}" aria-label="조합 이름" data-dirty>${i ? '' : ' <span class="tag blue">기본</span>'}</td>
      <td><input type="color" id="pb-${p.id}" data-mini="${p.id}" value="${p.background}" aria-label="배경색" data-dirty></td>
      <td><input type="color" id="pa-${p.id}" data-mini="${p.id}" value="${p.accent}" aria-label="글자색" data-dirty></td>
      <td>${usingPalette(p).length}개</td>
      <td><div class="ops"><button class="main" data-palact="save" data-id="${p.id}">저장</button> ${i ? `<button data-palact="first" data-id="${p.id}">기본으로</button>` : ''} ${list.length > 1 ? `<button class="danger" data-palact="del" data-id="${p.id}">삭제</button>` : ''}</div></td>
    </tr>`).join('')}</tbody></table></div>`;
  list.forEach(p => $('#mini-' + p.id).append(sample(p)));
}
const fields = id => ['pn-' + id, 'pb-' + id, 'pa-' + id];
function changePalettes(what, title, run, say, saved){
  keep(saved, () => { update(run, what, title); render(); });
  toast(say);
}
function savePalette(id){
  const old = palettes().find(p => p.id === id);
  const next = {id, name: $('#pn-' + id).value.trim(), background: $('#pb-' + id).value, accent: $('#pa-' + id).value};
  if(!next.name) return toast('조합 이름을 입력해 주세요');
  const users = usingPalette(old).map(c => c.id);
  const run = apply => changePalettes('색 조합 저장', next.name, s => {
    Object.assign(s.palettes.find(p => p.id === id), next);
    if(apply) s.courses.filter(c => users.includes(c.id)).forEach(c => Object.assign(c.thumb, {background: next.background, accent: next.accent}));
  }, apply ? `조합과 코스 ${users.length}개의 색을 바꿨어요` : '저장했어요', k => fields(id).includes(k));
  if(sameColor(old, next) || !users.length) return run(false);
  const d = $('#dialog');
  d.innerHTML = `<h3>이 색을 쓰는 코스 ${users.length}개도 바꿀까요?</h3><p class="info">조합만 저장하면 코스는 지금 색을 그대로 써요</p><div class="actions"><button data-x>취소</button><button data-only>조합만 저장</button><button class="main" data-y>코스도 바꾸기</button></div>`;
  d.querySelector('[data-x]').onclick = () => d.close();
  d.querySelector('[data-only]').onclick = () => { d.close(); run(false); };
  d.querySelector('[data-y]').onclick = () => { d.close(); run(true); };
  d.showModal();
}
document.addEventListener('input', e => {
  const id = e.target.dataset.mini; if(!id) return;
  $('#mini-' + id).replaceChildren(sample({background: $('#pb-' + id).value, accent: $('#pa-' + id).value}));
});
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if(!b) return;
  const {pal, palact, id} = b.dataset;
  if(pal){
    const p = palettes().find(x => x.id === pal);
    draft.thumb = {...thumbOf(draft), background: p.background, accent: p.accent};
    $('[data-th=background]').value = p.background; $('[data-th=accent]').value = p.accent;
    drawThumb(); markSwatch(); mark();
  }else if('palsave' in b.dataset){
    const t = thumbOf(draft);
    if(palettes().some(p => sameColor(p, t))) return toast('이미 있는 색 조합이에요');
    const item = {id: 'p' + Date.now(), name: `새 조합 ${palettes().length + 1}`, background: t.background, accent: t.accent};
    update(s => s.palettes.push(item), '색 조합 추가', item.name);
    $('[data-palsave]').parentElement.outerHTML = paletteButtons(t); mark();
    toast('저장했어요. 이름은 썸네일 색 메뉴에서 바꿀 수 있어요');
  }else if(palact === 'add'){
    const item = {id: 'p' + Date.now(), name: `새 조합 ${palettes().length + 1}`, background: '#161616', accent: '#ffffff'};
    changePalettes('색 조합 추가', item.name, s => s.palettes.push(item), '추가했어요. 색을 고르고 저장해 주세요');
  }else if(palact === 'save') savePalette(id);
  else if(palact === 'first'){
    const p = palettes().find(x => x.id === id);
    ask(`${p.name}을(를) 기본 색으로 할까요?`, '썸네일을 따로 고치지 않은 코스의 색이 모두 바뀌어요', '기본으로', () =>
      changePalettes('기본 색 변경', p.name, s => s.palettes.sort((a,b) => (b.id === id) - (a.id === id)), '기본 색을 바꿨어요'));
  }else if(palact === 'del'){
    const p = palettes().find(x => x.id === id);
    ask('이 색 조합을 삭제할까요?', '이 색을 이미 쓰는 코스는 그대로예요', '삭제', () =>
      changePalettes('색 조합 삭제', p.name, s => s.palettes = s.palettes.filter(x => x.id !== id), '삭제했어요', k => fields(id).includes(k)));
  }
});
