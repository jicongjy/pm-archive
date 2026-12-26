/* 할 일, 신고, 장소, 지원 안내, 배너. template.html의 store, ask, toast, esc를 함께 쓴다 */
const REASON = {personal:'개인정보', defamation:'명예훼손, 비방', ad:'광고', wrong:'사실과 다름', other:'기타'};
const STATE = {new:'새 신고', temp:'임시 블라인드', hidden:'블라인드', kept:'게시 유지'};
const CATEGORY = ['유적','음식점','카페','산책','책방','소품','시장','간식'];
const ITEM = {one_person:'1인 주문', solo_seat:'혼자 앉을 자리', quiet_time:'한산한 때', after_dark:'어두워진 뒤', hook:'혼자 가는 이유', intro:'소개', menu:'메뉴', note:'참고'};
const METHOD = {phone:'전화', visit:'방문', official:'공식 자료'};
const WEEKDAY = '일월화수목금토';
const REGIONS = [...new Set(SEED.courses.map(c => c.region))];
const DAY_MS = 864e5;
const today = () => new Date().toLocaleDateString('sv-SE');
const addDays = (date, n) => new Date(new Date(date + 'T00:00:00').getTime() + n * DAY_MS).toLocaleDateString('sv-SE');
const daysLeft = date => Math.round((new Date(date + 'T00:00:00') - new Date(today() + 'T00:00:00')) / DAY_MS);
const opts = (list, cur, empty) => (empty != null ? `<option value="">${esc(empty)}</option>` : '') + list.map(([v,l]) => `<option value="${esc(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${esc(l)}</option>`).join('');
const table = (heads, rows, empty) => rows.length ? `<div class="scroll"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : `<p class="empty">${empty}</p>`;
const link = (act, id, text) => `<button class="open" data-act="${act}" data-id="${esc(id)}">${esc(text)}</button>`;

let formDirty = false, sel = null;
const mf = {reportState:'', placeRegion:REGIONS[0], placeQuery:'', placeState:''};
const pickedPlaces = new Set();

/* 다시 그려도 아직 저장하지 않은 입력은 남긴다. saved: 방금 저장한 칸 */
const fieldKey = el => el.id || (el.dataset.h && 'h:' + el.dataset.h) || (el.dataset.r && 'r:' + el.dataset.r);
const changed = el => el.type === 'checkbox' ? el.checked !== el.defaultChecked
  : el.tagName === 'SELECT' ? el.selectedIndex !== Math.max(0, [...el.options].findIndex(o => o.defaultSelected))
  : el.value !== el.defaultValue;
function keep(saved, run){
  const kept = [...document.querySelectorAll('#view input, #view select, #view textarea')]
    .filter(el => fieldKey(el) && changed(el) && !saved?.(fieldKey(el)))
    .map(el => [fieldKey(el), el.type === 'checkbox' ? el.checked : el.value]);
  run();
  document.querySelectorAll('#view input, #view select, #view textarea').forEach(el => {
    const hit = kept.find(([k]) => k === fieldKey(el)); if(!hit) return;
    if(el.type === 'checkbox') el.checked = hit[1]; else el.value = hit[1];
    if('dirty' in el.dataset) formDirty = true;
  });
}

function update(run, what, title, region){
  const s = store.read();
  run(s);
  s.log.unshift({at: Date.now(), what, title, region: region || ''});
  store.write(s);
  formDirty = false;
}
function applyHidden(){
  const places = store.read().places;
  Object.entries(P).forEach(([id,p]) => p.blocked = !!places[id]?.hidden);
}

const TONE = {new:'red', temp:'orange', hidden:'', kept:'green'};
function badge(){
  const s = store.read(), count = n => n ? `<span class="count">${n}</span>` : '';
  $('header [data-go=reports]').innerHTML = '신고' + count(s.reports.filter(r => r.status === 'new').length);
  $('header [data-go=hours]').innerHTML = '영업시간 제보' + count(s.hoursAnswers.filter(h => !h.checked).length);
}

/* 할 일 */
function renderTodo(){
  const s = store.read();
  const fresh = s.reports.filter(r => r.status === 'new');
  const due = s.reports.filter(r => r.status === 'temp' && daysLeft(r.until) <= 7);
  const unnotified = s.reports.filter(r => r.status !== 'new' && !r.notified);
  const gone = s.courses.filter(c => status(c) === '노출 중단');
  const guides = s.guides.filter(g => !g.hidden && ((g.ends_on && daysLeft(g.ends_on) <= 14) || daysLeft(g.checked_on) <= -30));
  const hours = s.hoursAnswers.filter(h => !h.checked);
  const rows = [
    ['검토 전 코스', s.courses.filter(c => !c.reviewed).length, 'review', '내용을 확인한 뒤 검토 끝으로 표시해요'],
    ['새 신고', fresh.length, 'reports', '내용 확인 후 블라인드, 임시 블라인드, 게시 유지 중에서 선택해요'],
    ['만료 7일 이내 임시 블라인드', due.length, 'reports', '만료 전에 다시 검토해요'],
    ['처리 결과 미발송 신고', unnotified.length, 'reports', '문구를 복사해 보낸 뒤 발송 완료를 눌러요'],
    ['숨긴 장소로 노출 중단된 코스', gone.length, 'list', '장소를 변경하면 다시 노출돼요'],
    ['재확인할 지원 안내', guides.length, 'guides', '종료일이 14일 이내이거나 확인한 지 30일이 지났어요'],
    ['영업시간 불일치 제보', hours.length, 'hours', '확인 후 장소의 영업시간을 수정해요']
  ];
  $('#view').innerHTML = `<div class="filters"><h2>할 일</h2></div>` + table(['할 일','건수','처리 방법',''],
    rows.map(([name, n, to, how]) => `<tr class="${n ? 'hot' : ''}"><td>${name}</td><td>${n ? `<span class="tag ${to === 'reports' || to === 'list' ? 'red' : 'orange'}">${n}건</span>` : '<span class="tag">없음</span>'}</td><td class="wide">${how}</td><td>${to === 'review' ? '<button data-act="toReview">바로가기</button>' : `<button data-go="${to}">바로가기</button>`}</td></tr>`), '');
}

/* 영업시간 제보 */
function renderHours(){
  const list = store.read().hoursAnswers.filter(h => !h.checked);
  $('#view').innerHTML = `<div class="filters"><h2>영업시간 제보</h2><span class="sub">총 ${list.length}건 (예시 데이터)</span></div>
    <div class="sub">후기에서 영업시간이 안내와 달랐다고 답한 장소예요.</div>`
    + table(['장소','지역','방문 시점',''], list.map(h => `<tr><td class="wide">${esc(P[h.place_id]?.name || h.name)}</td><td>${esc(P[h.place_id]?.region || '')}</td><td>${esc(h.when)}</td><td>${P[h.place_id] ? `<button data-act="place" data-id="${h.place_id}">영업시간 수정</button> ` : ''}<button data-act="hoursDone" data-id="${h.id}">확인 완료</button></td></tr>`), '확인할 제보가 없어요');
}

/* 신고 */
const sameReview = (s, r) => s.reports.filter(x => x.review.id === r.review.id);
function renderReports(){
  const s = store.read();
  if(sel){ const r = s.reports.find(x => x.id === sel); if(r) return renderReport(s, r); sel = null; }
  const rows = s.reports.filter(r => !mf.reportState || r.status === mf.reportState);
  $('#view').innerHTML = `<div class="filters"><select data-mf="reportState" aria-label="처리 상태">${opts(Object.entries(STATE), mf.reportState, '모든 상태')}</select><span class="sub">총 ${rows.length}건 (예시 데이터)</span></div>`
    + table(['접수일','신고 사유','후기','장소','누적 신고','상태'], rows.map(r => `<tr><td>${esc(r.at)}</td><td><span class="tag blue">${REASON[r.reason]}</span></td><td class="wide">${link('report', r.id, r.review.body || '(본문 없음, 선택 답변만)')}</td><td>${esc(r.review.place)}</td><td>${sameReview(s, r).length}</td><td><span class="tag ${TONE[r.status]}">${STATE[r.status]}${r.status === 'temp' ? `, ${daysLeft(r.until) < 0 ? '기한 지남' : daysLeft(r.until) + '일 남음'}` : ''}</span></td></tr>`), '신고가 없어요');
}
function messages(r){
  const why = REASON[r.reason];
  if(r.status === 'hidden') return [['작성자에게', `작성하신 후기를 블라인드 처리했어요. 사유: ${why}. 재검토를 원하시면 (연락처: )로 알려 주세요`], ['신고한 사람에게', '신고하신 후기를 확인해 블라인드 처리했어요']];
  if(r.status === 'temp') return [['작성자에게', `작성하신 후기를 ${r.until}까지 임시 블라인드 처리했어요. 의견이 있으시면 (연락처: )로 알려 주세요`]];
  if(r.status === 'kept') return [['신고한 사람에게', `신고하신 후기를 확인한 결과 게시를 유지해요. 사유: ${r.note || '(처리 사유를 입력해 주세요)'}`]];
  return [];
}
// 지금 그 후기가 가려져 있는지. 같은 후기의 다른 신고까지 함께 본다
const blindOf = (s, r) => sameReview(s, r).find(x => ['hidden','temp'].includes(x.status));
function renderReport(s, r){
  const blind = blindOf(s, r);
  const others = s.reports.filter(x => x.review.author === r.review.author && x.review.id !== r.review.id && ['hidden','temp'].includes(x.status));
  $('#view').innerHTML = `<div class="edit">
    <div><button data-act="back">목록으로</button></div>
    ${table(['항목','내용'], [
      ['장소', r.review.place], ['작성자', r.review.author], ['후기', r.review.body || '(본문 없음)'], ['선택 답변', r.review.answers || '(없음)'],
      ['신고 사유', REASON[r.reason]], ['신고 내용', sameReview(s, r).map(x => x.detail).filter(Boolean).join(' / ') || '(없음)'],
      ['누적 신고', sameReview(s, r).length + '건'], ['작성자의 다른 블라인드 후기', others.length + '건'], ['상태', STATE[r.status] + (r.until && r.status === 'temp' ? ` (${r.until}까지)` : '')], ['결과 발송일', r.notified || '미발송']
    ].map(([k,v]) => `<tr><td>${k}</td><td class="wide">${esc(v)}</td></tr>`), '')}
    <div class="fields"><label>처리 사유<textarea id="note" rows="2" data-dirty>${esc(r.note)}</textarea></label></div>
    <div class="filters">
      <button class="main" data-act="handle" data-id="hidden">블라인드</button>
      ${blind?.status === 'hidden' ? '' : `<button class="danger" data-act="handle" data-id="temp">${blind ? `임시 블라인드 유지 (${blind.until}까지)` : '임시 블라인드 (30일)'}</button>`}
      <button data-act="handle" data-id="kept">${blind ? '블라인드 해제' : '게시 유지'}</button>
    </div>
    ${messages(r).length ? `<h3>처리 결과 안내 문구</h3>` + table(['받는 사람','문구',''], messages(r).map(([who, text]) => `<tr><td>${who}</td><td class="wide">${esc(text)}</td><td><button data-act="copy" data-id="${esc(text)}">복사</button></td></tr>`), '') + `<div><button data-act="notified" ${r.notified ? 'disabled' : ''}>발송 완료</button></div>` : ''}
  </div>`;
}
function handle(state){
  const s = store.read(), r = s.reports.find(x => x.id === sel), note = $('#note').value.trim();
  if(state === 'kept' && !note) return toast('처리 사유를 입력해 주세요');
  const n = sameReview(s, r).length;
  // 이미 임시 블라인드 중이면 처음 만료일을 그대로 둔다. 다시 눌러도 30일이 늘지 않는다
  const blind = blindOf(s, r);
  const until = state !== 'temp' ? '' : blind?.status === 'temp' ? blind.until : addDays(today(), 30);
  const run = () => {
    update(s => sameReview(s, r).forEach(x => { x.status = state; x.note = note; x.handled = today(); x.notified = ''; x.until = until; }),
      STATE[state], '후기 신고: ' + r.review.place, '');
    render(); toast(n > 1 ? `같은 후기의 신고 ${n}건을 함께 처리했어요` : '처리했어요');
  };
  if(state === 'kept') return run();
  const body = (state === 'temp' ? `${until}까지 이용자 화면에 노출되지 않아요` : '이용자 화면에서 바로 사라져요. 나중에 해제할 수 있어요')
    + (n > 1 ? `\n같은 후기의 신고 ${n}건도 함께 처리돼요` : '');
  ask(state === 'temp' ? '이 후기를 임시 블라인드할까요?' : '이 후기를 블라인드할까요?', body, STATE[state], run);
}

/* 장소 */
function placeBar(){
  const off = pickedPlaces.size ? '' : ' disabled';
  $('#bar').innerHTML = bulkBar(pickedPlaces.size, `<select id="bc" aria-label="적용할 노출 분류">${opts(CATEGORY.map(c => [c,c]), $('#bc')?.value, '분류 선택')}</select><button data-act="bulkCat"${off}>분류 적용</button>`);
  const all = $('[data-all]'), boxes = [...document.querySelectorAll('[data-ck]')];
  if(all) all.checked = boxes.length > 0 && boxes.every(b => b.checked);
}
const PLACE_STATE = {noCat: e => !e.category, noFact: e => !Object.keys(e.facts || {}).length && !e.hours, hidden: e => e.hidden};
function renderPlaces(){
  if(sel && P[sel]) return renderPlace(sel);
  $('#view').innerHTML = `<div class="filters"><select data-mf="placeRegion" aria-label="지역">${opts(REGIONS.map(r => [r,r]), mf.placeRegion)}</select><select data-mf="placeState" aria-label="장소 상태">${opts([['noCat','분류 없음'],['noFact','확인한 정보 없음'],['hidden','숨김']], mf.placeState, '모든 장소')}</select><input id="pq" placeholder="장소 이름" aria-label="장소 이름" style="width:200px" value="${esc(mf.placeQuery)}"><span class="sub" id="pc"></span></div><div class="filters" id="bar"></div><div id="pl"></div>`;
  const list = () => {
    const s = store.read();
    mf.placeQuery = $('#pq').value;
    const q = mf.placeQuery.trim().toLowerCase(), match = PLACE_STATE[mf.placeState];
    const found = Object.entries(P).filter(([id,p]) => p.region === mf.placeRegion && p.name.toLowerCase().includes(q) && (!match || match(s.places[id] || {}))).sort((a,b) => a[1].name.localeCompare(b[1].name, 'ko'));
    const shown = found.slice(0,100);
    [...pickedPlaces].forEach(id => shown.some(x => x[0] === id) || pickedPlaces.delete(id));
    $('#pc').textContent = `${found.length}곳${found.length > 100 ? ', 앞의 100곳만 보여요' : ''}`;
    $('#pl').innerHTML = table(['<input type="checkbox" data-all aria-label="모두 선택">','이름','종류','노출 분류','확인한 정보','확인한 영업시간','상태'], shown.map(([id,p]) => {
      const e = s.places[id] || {};
      return `<tr><td><input type="checkbox" data-ck="${id}" aria-label="${esc(p.name)} 선택"${pickedPlaces.has(id) ? ' checked' : ''}></td><td class="wide">${link('place', id, p.name)}</td><td>${esc(p.kind)}</td><td>${esc(e.category || '')}</td><td>${Object.keys(e.facts || {}).length || ''}</td><td>${e.hours ? '있음' : ''}</td><td><span class="tag ${e.hidden ? '' : 'green'}">${e.hidden ? '숨김' : '노출'}</span></td></tr>`;
    }), '찾는 장소가 없어요');
    placeBar();
  };
  $('#pq').oninput = list; list();
}
function bulkCategory(){
  const category = $('#bc').value, ids = [...pickedPlaces];
  if(!category) return toast('분류를 선택해 주세요');
  ask(`장소 ${ids.length}곳의 노출 분류를 바꿀까요?`, `모두 ${category}(으)로 바뀌어요`, '바꾸기', () => {
    const s = store.read();
    ids.forEach(id => { (s.places[id] ||= {}).category = category; s.log.unshift({at: Date.now(), what: '노출 분류 저장', title: P[id].name, region: P[id].region}); });
    store.write(s); pickedPlaces.clear(); render(); toast(`${ids.length}곳의 분류를 바꿨어요`);
  });
}
const hhmm = m => m == null ? '' : String(Math.floor(m / 60) % 24).padStart(2,'0') + ':' + String(m % 60).padStart(2,'0');
const mins = t => t ? +t.slice(0,2) * 60 + +t.slice(3) : null;
function renderPlace(id){
  const p = P[id], e = store.read().places[id] || {}, used = store.courses().filter(c => c.places.some(x => x.place_id === id));
  const hrs = e.hours || [];
  $('#view').innerHTML = `<div class="edit">
    <div><button data-act="back">목록으로</button></div>
    <h2>${esc(p.name)}</h2>
    <div class="info">${esc([p.region, p.kind, p.hours && '공공데이터 영업시간: ' + p.hours, p.closed && '공공데이터 휴무일: ' + p.closed].filter(Boolean).join('\n'))}</div>
    <div class="fields"><label>노출 분류<select id="cat" data-dirty>${opts(CATEGORY.map(c => [c,c]), e.category, '정하지 않음')}</select></label></div>
    <div class="filters"><button class="main" data-act="saveCat">분류 저장</button><button data-act="hidePlace">${e.hidden ? '노출하기' : '장소 숨기기'}</button><span class="sub">이 장소를 쓰는 코스 ${used.length}개</span></div>

    <div class="day"><h3>확인한 정보</h3></div>
    ${table(['항목','내용','확인일','방법',''], Object.entries(e.facts || {}).map(([k,f]) => `<tr><td>${ITEM[k]}</td><td class="wide">${esc(f.value)}</td><td>${esc(f.checked_on)}</td><td>${METHOD[f.method]}</td><td><button data-act="delFact" data-id="${k}">삭제</button></td></tr>`), '아직 확인한 정보가 없어요')}
    <div class="filters">
      <select id="fi" aria-label="항목">${opts(Object.entries(ITEM))}</select>
      <input id="fv" placeholder="확인한 내용" aria-label="확인한 내용" style="flex:1;min-width:180px" data-dirty>
      <input id="fd" type="date" aria-label="확인일" style="width:auto" max="${today()}">
      <select id="fm" aria-label="확인 방법">${opts(Object.entries(METHOD), '', '확인 방법')}</select>
      <button data-act="addFact">정보 저장</button>
    </div>

    <div class="day"><h3>확인한 영업시간</h3><button data-act="copyMon">월요일 시간 일괄 적용</button></div>
    ${table(['요일','영업 시작','영업 종료','브레이크 타임 시작','브레이크 타임 종료'], [1,2,3,4,5,6,0].map(d => {
      const h = hrs.find(x => x.weekday === d) || {};
      return `<tr><td>${WEEKDAY[d]}</td>${['opens','closes','breakStart','breakEnd'].map(k => `<td><input type="time" data-h="${d}-${k}" data-dirty aria-label="${WEEKDAY[d]}요일 ${{opens:'영업 시작', closes:'영업 종료', breakStart:'브레이크 타임 시작', breakEnd:'브레이크 타임 종료'}[k]}" value="${hhmm(h[k])}"></td>`).join('')}</tr>`;
    }), '')}
    <div class="info">영업 시작과 종료를 모두 비운 요일은 휴무로 저장돼요. 자정 이후에 끝나면 종료 시각을 그대로 입력해 주세요.</div>
    <div class="filters"><button class="main" data-act="saveHours">영업시간 저장</button>${e.hours ? '<button data-act="delHours">확인한 영업시간 삭제</button>' : ''}</div>
  </div>`;
}
function placeUpdate(id, what, run, say, saved){
  keep(saved, () => {
    update(s => { const e = s.places[id] ||= {}; run(e); }, what, P[id].name, P[id].region);
    applyHidden(); render();
  });
  toast(say);
}
const isHours = k => k.startsWith('h:'), isFact = k => ['fi','fv','fd','fm'].includes(k);
function saveHours(){
  const rows = [];
  for(const d of [0,1,2,3,4,5,6]){
    const v = k => mins($(`[data-h="${d}-${k}"]`).value);
    const opens = v('opens'); let closes = v('closes'), bs = v('breakStart'), be = v('breakEnd');
    if(opens == null && closes == null) continue;
    if(opens == null || closes == null) return toast(`${WEEKDAY[d]}요일의 영업 시작과 종료를 모두 입력해 주세요`);
    if(closes <= opens) closes += 1440;
    if((bs == null) !== (be == null) || (bs != null && !(opens < bs && bs < be && be < closes))) return toast(`${WEEKDAY[d]}요일의 브레이크 타임을 확인해 주세요`);
    rows.push({weekday:d, opens, closes, breakStart:bs, breakEnd:be});
  }
  if(!rows.length) return toast('영업 요일을 하루 이상 입력해 주세요');
  placeUpdate(sel, '영업시간 저장', e => e.hours = rows, '저장했어요. 공공데이터보다 먼저 적용돼요', isHours);
}

/* 지원 안내와 배너: 같은 방식의 목록과 입력 */
function renderForm(kind){
  const s = store.read(), list = s[kind], g = sel === 'new' ? {regions:[]} : list.find(x => x.id === sel);
  const guide = kind === 'guides';
  if(!g){
    sel = null;
    const rows = list.map((x,i) => `<tr><td class="wide">${link('item', x.id, x.title)}</td><td>${esc(guide ? x.regions.join(', ') : x.region || '모든 지역')}</td>
      ${guide ? `<td>${esc(x.checked_on)}</td><td>${esc(x.ends_on || '미확인')}</td><td><span class="tag ${x.hidden ? '' : x.ends_on && daysLeft(x.ends_on) < 0 ? 'orange' : 'green'}">${x.hidden ? '숨김' : x.ends_on && daysLeft(x.ends_on) < 0 ? '종료' : '노출'}</span></td>`
        : `<td><span class="tag ${x.hidden ? '' : 'green'}">${x.hidden ? '숨김' : '노출'}</span></td><td><button data-act="up" data-id="${x.id}" ${i ? '' : 'disabled'}>위로</button></td>`}</tr>`);
    $('#view').innerHTML = `<div class="filters"><h2>${guide ? '지원 안내' : '배너'}</h2><button class="main end" data-act="item" data-id="new">${guide ? '지원 안내 등록' : '배너 등록'}</button></div>`
      + table(guide ? ['이름','지역','확인일','종료일','상태'] : ['제목','지역','상태','순서'], rows, guide ? '지원 안내가 없어요' : '배너가 없어요');
    return;
  }
  const field = (id, label, value, type = 'text') => `<label>${label}<input id="${id}" type="${type}" value="${esc(value)}" data-dirty></label>`;
  $('#view').innerHTML = `<div class="edit"><div><button data-act="back">목록으로</button></div>
    <h2>${sel === 'new' ? (guide ? '지원 안내 등록' : '배너 등록') : esc(g.title)}</h2>
    <div class="fields">
      ${field('title', guide ? '이름' : '제목', g.title)}
      <label>내용<textarea id="body" rows="3" data-dirty>${esc(g.body)}</textarea></label>
      ${guide ? `<label>지역<span class="chips" style="padding:0">${REGIONS.map(r => `<span><input type="checkbox" style="width:auto" data-r="${r}" data-dirty ${g.regions.includes(r) ? 'checked' : ''}> ${r}</span>`).join('&nbsp; ')}</span></label>`
        : `<label>지역<select id="region" data-dirty>${opts(REGIONS.map(r => [r,r]), g.region, '모든 지역')}</select></label>`}
      ${field('link', '연결 주소', g.link, 'url')}
      ${guide ? field('checked_on', '확인일', g.checked_on || today(), 'date') + field('ends_on', '종료일', g.ends_on, 'date')
        : field('button_label', '버튼명', g.button_label) + field('photo_url', '사진 주소', g.photo_url, 'url')}
    </div>
    <div class="filters"><button class="main" data-act="saveItem">저장</button>${sel === 'new' ? '' : `<button data-act="hideItem">${g.hidden ? '노출하기' : '숨기기'}</button>`}<span class="sub">${sel === 'new' ? '새로 등록하면 숨김 상태로 저장돼요' : ''}</span></div>
  </div>`;
}
function saveItem(){
  const kind = page, guide = kind === 'guides', val = id => ($('#' + id)?.value || '').trim();
  const item = {title: val('title'), body: val('body'), link: val('link')};
  if(!item.title) return toast('제목을 입력해 주세요');
  if(item.link && !/^https:\/\//.test(item.link)) return toast('연결 주소는 https://로 시작해야 해요');
  if(guide){
    Object.assign(item, {checked_on: val('checked_on'), ends_on: val('ends_on'), regions: [...document.querySelectorAll('[data-r]:checked')].map(x => x.dataset.r)});
    if(!item.checked_on) return toast('확인일을 입력해 주세요');
  }else{
    Object.assign(item, {region: val('region'), button_label: val('button_label'), photo_url: val('photo_url')});
    if(!!item.button_label !== !!item.link) return toast('버튼명과 연결 주소는 함께 입력해 주세요');
    if(item.photo_url && !/^https:\/\//.test(item.photo_url)) return toast('사진 주소는 https://로 시작해야 해요');
  }
  const id = sel === 'new' ? kind[0] + Date.now() : sel;
  update(s => { const i = s[kind].findIndex(x => x.id === id); i < 0 ? s[kind].push({id, hidden:true, ...item}) : Object.assign(s[kind][i], item); },
    (guide ? '지원 안내' : '배너') + ' 저장', item.title);
  sel = id; render(); toast('저장했어요');
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if(!b) return;
  const {act, id} = b.dataset;
  const stay = () => { formDirty = false; render(); window.scrollTo(0,0); };
  const guard = run => formDirty ? ask('저장하지 않고 나갈까요?', '저장하지 않은 내용은 사라져요', '나가기', () => { formDirty = false; run(); }) : run();
  if(act === 'back') guard(() => { sel = null; stay(); });
  else if(act === 'report' || act === 'item'){ sel = id; stay(); }
  else if(act === 'place'){ page = 'places'; sel = id; stay(); }
  else if(act === 'handle') handle(id);
  else if(act === 'bulkCat') bulkCategory();
  else if(act === 'toReview'){ page = 'list'; sel = null; Object.assign(filter, {q:'', region:'', state:'', days:'', review:'todo'}); stay(); }
  else if(act === 'copy') navigator.clipboard.writeText(id).then(() => toast('복사했어요'), () => toast('복사하지 못했어요. 문구를 끌어서 복사해 주세요'));
  else if(act === 'notified'){ const r = store.read().reports.find(x => x.id === sel); keep(null, () => { update(s => sameReview(s, r).forEach(x => x.notified = today()), '결과 발송', '후기 신고: ' + r.review.place); render(); }); }
  else if(act === 'hoursDone'){ const h = store.read().hoursAnswers.find(x => x.id === id); update(s => s.hoursAnswers.find(x => x.id === id).checked = true, '영업시간 답 확인', P[h.place_id]?.name || h.name); render(); }
  else if(act === 'saveCat') { const value = $('#cat').value; placeUpdate(sel, '노출 분류 저장', x => x.category = value, '저장했어요', k => k === 'cat'); }
  else if(act === 'hidePlace'){
    const hidden = !store.read().places[sel]?.hidden, n = store.courses().filter(c => c.places.some(x => x.place_id === sel)).length;
    const run = () => placeUpdate(sel, hidden ? '장소 숨김' : '장소 노출', x => x.hidden = hidden, hidden ? '숨겼어요' : '노출했어요');
    hidden ? ask('이 장소를 숨길까요?', n ? `이 장소가 들어간 코스 ${n}개도 노출이 중단돼요` : '이용자 화면에 노출되지 않아요', '숨기기', run) : run();
  }
  else if(act === 'addFact'){
    const k = $('#fi').value, value = $('#fv').value.trim(), checked_on = $('#fd').value, method = $('#fm').value;
    if(!value) return toast('확인한 내용을 입력해 주세요');
    if(!checked_on || !method) return toast('확인일과 확인 방법을 선택해 주세요');
    if(checked_on > today()) return toast('확인일은 오늘까지만 선택할 수 있어요');
    placeUpdate(sel, '확인한 정보 저장', x => (x.facts ||= {})[k] = {value, checked_on, method}, '저장했어요', isFact);
  }
  else if(act === 'delFact') ask('확인한 정보를 삭제할까요?', ITEM[id], '삭제', () => placeUpdate(sel, '확인 정보 삭제', x => delete x.facts[id], '삭제했어요'));
  else if(act === 'copyMon'){ for(const k of ['opens','closes','breakStart','breakEnd']){ const v = $(`[data-h="1-${k}"]`).value; for(const d of [0,2,3,4,5,6]) $(`[data-h="${d}-${k}"]`).value = v; } formDirty = true; }
  else if(act === 'saveHours') saveHours();
  else if(act === 'delHours') ask('확인한 영업시간을 삭제할까요?', '공공데이터 영업시간이 다시 적용돼요', '삭제', () => placeUpdate(sel, '확인 영업시간 삭제', x => delete x.hours, '삭제했어요', isHours));
  else if(act === 'saveItem') saveItem();
  else if(act === 'hideItem'){ const x = store.read()[page].find(y => y.id === sel); keep(null, () => { update(s => s[page].find(y => y.id === sel).hidden = !x.hidden, x.hidden ? '노출' : '숨김', x.title); render(); }); toast(x.hidden ? '노출했어요' : '숨겼어요'); }
  else if(act === 'up'){ const t = store.read().banners.find(x => x.id === id).title; update(s => { const i = s.banners.findIndex(x => x.id === id); [s.banners[i-1], s.banners[i]] = [s.banners[i], s.banners[i-1]]; }, '배너 순서', t); render(); }
});
document.addEventListener('input', e => { if('dirty' in e.target.dataset) formDirty = true; });
document.addEventListener('change', e => { const k = e.target.dataset.mf; if(k){ mf[k] = e.target.value; render(); } });
window.addEventListener('beforeunload', e => { if(formDirty) e.preventDefault(); });
applyHidden();
