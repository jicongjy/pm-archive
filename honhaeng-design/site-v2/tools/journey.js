// 사용자 여정 검사. 예전에 지적받은 것과 다섯 상황(처음 온 사람, 지역을 안 정한 사람, 일정이 있는 사람, 여행 중, 다녀온 사람)을 휴대폰과 PC에서 실제로 눌러 본다.
// 실행: node tools/journey.js
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path'),ROOT=path.dirname(__dirname);
const TYPE={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webmanifest:'application/json'};
const server=http.createServer((q,r)=>{const f=path.join(ROOT,path.normalize(decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':(TYPE[f.split('.').pop()]||'application/octet-stream')+';charset=utf-8'});fs.createReadStream(f).pipe(r)});
const iso=o=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const w=p=>p.waitForTimeout(350),see=(p,s)=>p.locator(s).first().waitFor({state:'visible',timeout:5000}),hit=async(p,s)=>{await p.locator(s).first().click({timeout:5000});await w(p)};
const must=(c,t)=>{if(!c)throw new Error(t)};
const trips=p=>p.evaluate(()=>window.__S.trips.map(t=>({name:t.name,date:t.date,n:t.alts[t.cur].days.map(d=>d.length)})));
const moveTrip=(p,o)=>p.evaluate(d=>{window.__S.trips[window.__S.trips.length-1].date=d;window.__S.trip=window.__S.trips.length-1},iso(o));
const draw=async p=>{if(await p.locator('.shelf.pick .pkhead').count()===0){await hit(p,'.shelf.pick .btn[data-draw]');await see(p,'.shelf.pick .pkhead');await p.waitForTimeout(1800)}};
const newCourse=async p=>{await draw(p);await hit(p,'.shelf.pick .pkbox .btn[data-plan], .shelf.pick .btn');const d=p.locator('.shade.dyn .btn:not(.line)');if(await d.count()){await d.first().click();await w(p)}const k=p.getByText('건너뛰기');if(await k.count()&&await k.first().isVisible()){await k.first().click();await w(p)}};
const J={
 '처음 온 사람: 첫 화면, 코스 보기, 일정 만들기, 새로 열어도 남음':async p=>{
  must(/혼자 가도 괜찮은지/.test(await p.innerText('.hintro')),'첫 화면 약속 문구 없음');
  await draw(p);await hit(p,'.shelf.pick .pkhead');await see(p,'#sheet .pkstops, #sheet .alone, #sheet .hmap');must(await p.locator('#sheet .do').count()>=3,'코스에 할 일이 없음');
  await p.goBack();await w(p);await newCourse(p);const a=await trips(p);must(a.some(t=>t.n[0]>=3),'일정에 안 들어감 '+JSON.stringify(a));
  await hit(p,'.askdate');await p.fill('.shade.dyn [data-f="date"]',iso(5));await hit(p,'.shade.dyn .btn:not(.line)');a.forEach((x,i)=>{if(i===a.length-1)x.date=iso(5)});must(!await p.locator('.askdate').count(),'날짜를 정해도 안내가 남음');
  await hit(p,'#menu [data-go="explore"]');must(/5일 남았어요/.test(await p.innerText('.app')),'첫 화면에 남은 날이 없음');
  await p.reload();await p.waitForTimeout(900);const b=await trips(p);must(JSON.stringify(a)===JSON.stringify(b),'새로 열었더니 사라짐')},
 '지역을 안 정한 사람: 모든 지역 보기, 걱정으로 고르기, 다른 지역 코스':async p=>{
  await hit(p,'[data-rgopen]');must(await p.locator('[data-rg]').count()===6,'지역이 여섯 줄이 아님');await hit(p,'[data-rg="전체"]');
  must(/모든 지역|다섯 지역/.test(await p.innerText('.hintro')),'모든 지역 표시 없음');
  await draw(p);const n0=await p.innerText('.shelf.pick .pkhead');let changed=false;for(let i=0;i<5&&!changed;i++){await p.locator('.shelf.pick .pkbox .btn.line').first().click();await p.waitForTimeout(1100);await see(p,'.shelf.pick .pkhead');await p.waitForTimeout(1700);changed=(await p.innerText('.shelf.pick .pkhead'))!==n0}must(changed,'다른 코스가 안 나옴');
  await hit(p,'[data-rgopen]');await hit(p,'[data-rg="삼척"]');must(/삼척/.test(await p.innerText('.shelf.pick')),'삼척 코스가 안 나옴');await draw(p);must(/삼척/.test(await p.innerText('.shelf.pick .dsub')),'다른 지역 하루가 뽑힘');
  await hit(p,'[data-worry="late"]');await w(p)},
 '일정이 있는 사람: 장소 담기, 검색, 일정에 넣기, 시간 고치기, 빼고 되돌리기':async p=>{
  await p.fill('#q','국밥');await w(p);must(await p.locator('.pcard').count()>0,'검색 결과 없음');
  await hit(p,'.pcard [data-save]');must(await p.evaluate(()=>window.__S.saved.length)===1,'담기 안 됨');
  await hit(p,'.pcard');await see(p,'#sheet .alone');await hit(p,'#sheet [data-plan]');await hit(p,'.shade.dyn .btn:not(.line)');
  const before=(await trips(p)).reduce((n,t)=>n+t.n.reduce((a,b)=>a+b,0),0);must(before===1,'일정에 넣기 안 됨 '+before);
  if(await p.locator('#sheetwrap.on').count()){await p.keyboard.press('Escape');await w(p);if(await p.locator('#sheetwrap.on').count())await hit(p,'#sheet [data-sx]')}
  await p.evaluate(()=>{window.__S.seenCoach=true});await hit(p,'#menu [data-go="canvas"]');await see(p,'.hmap');
  if(p.phone){await hit(p,'[data-ed]');await hit(p,'#drawer [data-me*="time+"], #drawer [aria-label*="늦"], #drawer .stp button:last-child');await p.locator('#drawer').getByText('일정에서 삭제').click();await w(p);await hit(p,'.shade.dyn [data-yes]')}
  else{await hit(p,'.ev1');await hit(p,'.ev1 [data-del], .ev1 .x, .ev1 button');await hit(p,'.shade.dyn [data-yes]')}
  const cnt=async()=>(await trips(p)).reduce((n,t)=>n+t.n.reduce((a,b)=>a+b,0),0);must(await cnt()===0,'빼기 안 됨');
  await p.getByText('되돌리기').first().click();await w(p);must(await cnt()===1,'되돌리기 안 됨')},
 '여행 중인 사람: 오늘 화면, 다녀왔어요, 하루 마무리':async p=>{
  await newCourse(p);await moveTrip(p,0);await hit(p,'#menu [data-go="feed"]');await hit(p,'#liveTab');await see(p,'.hmap');
  await hit(p,'[data-chk]');must(await p.locator('.lc.done').count()>=1,'다녀왔어요가 안 됨');await hit(p,'[data-wrap]');await see(p,'[data-record]');await hit(p,'[data-record]');await see(p,'.shade.dyn')},
 '다녀온 사람: 첫 화면 안내, 후기 쓰기, 내 후기에서 보기':async p=>{
  await newCourse(p);await moveTrip(p,-4);await hit(p,'#menu [data-go="feed"]');await hit(p,'#menu [data-go="explore"]');must(/잘 다녀오셨어요/.test(await p.innerText('.app')),'다녀온 뒤 안내 없음');
  await hit(p,'#who');await hit(p,'[data-mytab="trip"]');await hit(p,'.trip .tbody');
  await hit(p,'#menu [data-go="feed"]');await hit(p,'.wpin, .pcard');await hit(p,'#sheet [data-rvopen]');await p.locator('#sheet .rvform button, #sheet [data-rv] , #sheet .xp button').first().click();await w(p);
  await p.fill('#sheet textarea','평일 낮이라 조용했어요');await hit(p,'#sheet [data-rvpost]');must(/조용했어요/.test(await p.innerText('#sheet')),'후기 저장 안 됨');
  await hit(p,'#sheet [data-sx]');await hit(p,'#who');await hit(p,'[data-mytab="review"]');must(/조용했어요/.test(await p.innerText('.app')),'내 후기에 없음')},
 '예전에 지적받은 것이 다시 생기지 않았는지':async p=>{const E=f=>p.evaluate(f),bad=[],ck=async(n,f)=>{let ok=false;try{ok=await f()}catch(e){n+=' ('+e.message.split('\n')[0]+')'}if(!ok)bad.push(n)};
  await ck('바깥 회색 여백',()=>E(()=>{const r=document.querySelector('.app').getBoundingClientRect();return r.left===0&&r.width===document.documentElement.clientWidth&&r.top<=0}));
  if(p.phone)await ck('오른쪽 카드가 걸치지 않음',()=>E(()=>[...document.querySelectorAll('.rail2')].every(r=>[...r.children].some(c=>{const b=c.getBoundingClientRect();return b.left<innerWidth-8&&b.right>innerWidth+8}))));
  await ck('총 개수가 보임',()=>E(()=>!/전체 \d+|900곳|코스 \d+개 중/.test(document.querySelector('.app').innerText)));
  await ck('전체 장소와 코스 링크가 보임',()=>E(()=>!/전체 장소와 코스/.test(document.body.innerText)));
  await ck('메뉴 아이콘 굵기가 달라짐',()=>E(()=>new Set([...document.querySelectorAll('#menu button:not([hidden]) svg')].map(x=>getComputedStyle(x).strokeWidth)).size<=1));
  await ck('썸네일 하트가 안 눌림',async()=>{await hit(p,'.rail2 .hbtn');return E(()=>window.__S.saved.length===1&&!document.querySelector('#sheetwrap.on'))});
  await ck('담은 곳을 눌러도 맨 위로 안 감',async()=>{await E(()=>scrollTo(0,1500));await w(p);await E(()=>document.querySelector('#candBtn').click());await w(p);return E(()=>scrollY===0&&window.__S.view==='my')});
  if(p.phone)await ck('올려 읽다 연 창이 잘림',async()=>{await hit(p,'#menu [data-go="feed"]');await E(()=>scrollTo(0,2200));await w(p);await E(()=>scrollTo(0,1500));await w(p);await E(()=>[...document.querySelectorAll('.wpin')].find(e=>{const r=e.getBoundingClientRect();return r.top>150&&r.bottom<760}).click());await w(p);const r=await E(()=>{const r=document.querySelector('#sheet').getBoundingClientRect(),x=document.querySelector('#sheet [data-sx]').getBoundingClientRect();return r.top>=-1&&r.top<30&&x.top>=0&&r.bottom>=innerHeight-2});await hit(p,'#sheet [data-sx]');return r});
  await hit(p,'#menu [data-go="explore"]');await newCourse(p);
  await ck('이동 시간이 없음',()=>E(()=>/걸어서 \d+분|걷기/.test(document.querySelector('.app').innerText)||innerWidth>760));
  if(p.phone){await ck('시간을 바꿔도 뒤 일정을 안 물어봄',async()=>{await hit(p,'[data-ed]');await p.locator('#drawer .stp button').nth(1).click();await w(p);const ok=/뒤에 있는 \d+곳도 \d+분 미룰까요/.test(await p.innerText('#drawer'))||/겹쳐서 뒤 일정도 미뤘어요/.test(await p.innerText('#toast'))&&await E(()=>{const S=window.__S,t=S.trips[S.trip],l=[...t.alts[t.cur].days[S.day]].sort((a,b)=>a.t-b.t);return l.every((e,i)=>!i||e.t>=l[i-1].t+l[i-1].d)});await p.goBack();await w(p);return ok});
   await ck('끌어서 순서가 안 바뀜',async()=>{const L=()=>E(()=>{const S=window.__S,t=S.trips[S.trip];return[...t.alts[t.cur].days[S.day]].sort((x,y)=>x.t-y.t).map(e=>e.name).join()}),a=await L(),_=await E(()=>document.querySelector('[data-mh]').scrollIntoView({block:'center'})),g=await p.locator('[data-mh]').first().boundingBox(),c=await p.context().newCDPSession(p),P=(type,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:g.x+g.width/2,y}]});const y=g.y+g.height/2;await P('touchStart',y);for(let i=1;i<=12;i++){await P('touchMove',y+i*9);await p.waitForTimeout(16)}await P('touchEnd');await w(p);return a!==await L()})}
  await ck('하나뿐인 여행이 안 지워짐',async()=>{await E(()=>{const S=window.__S;S.trips=[S.trips[S.trip]];S.trip=0;S.seenCoach=true;const t=document.querySelector('#tour');if(t)t.remove()});await hit(p,'#menu [data-go="canvas"]');await hit(p,'[data-tmenu]');await hit(p,'[data-tripdel]');await hit(p,'.shade.dyn [data-yes]');const n=()=>E(()=>window.__S.trips.reduce((n,t)=>n+t.alts.reduce((m,a)=>m+a.days.reduce((k,d)=>k+d.length,0),0),0));if(await n())return false;await p.getByText('되돌리기').first().click();await w(p);return await n()>0});
  if(p.phone)await ck('장소 화면이 옆으로 밀림',async()=>{for(const W of [320,360,390]){await p.setViewportSize({width:W,height:800});await hit(p,'.mlist .mbody[data-open]');const ok=await E(()=>{const e=document.querySelector('#sheet .mwrap');return e.scrollWidth<=e.clientWidth&&getComputedStyle(e).overflowX==='hidden'});await hit(p,'#sheet [data-sx]');if(!ok)return false}return true});
  await ck('첫 화면 사진이 안 넘어감',async()=>{await hit(p,'#menu [data-go="explore"]');await E(()=>{const r=document.querySelector('.hrail');r.style.scrollBehavior='auto';r.scrollLeft=r.clientWidth});await p.waitForTimeout(700);return E(()=>document.querySelectorAll('.hdots i')[1].classList.contains('on')&&document.querySelectorAll('.hpic')[1].naturalWidth>0&&!/하동/.test(document.querySelector('.hby').textContent))});
  await ck('여행지 창이 화면 밖으로 잘림',async()=>{await p.setViewportSize({width:p.viewportSize().width,height:600});await hit(p,'[data-rgopen]');const r=await E(()=>{const m=document.querySelector('.rgm').getBoundingClientRect(),b=document.querySelector('.rgm .acts').getBoundingClientRect(),l=document.querySelector('.rglist');l.scrollTop=9999;const z=l.lastElementChild.getBoundingClientRect();return m.top>=0&&m.bottom<=innerHeight&&b.bottom<=innerHeight&&z.bottom<=b.top+1});await hit(p,'.rgm [data-no]');return r});
  await ck('여행 중 되돌리기, 삭제 확인, 다녀왔어요 한 곳',async()=>{await hit(p,'#menu [data-go="explore"]');await hit(p,'#liveTab');await hit(p,'[data-trylive]');const L=()=>p.innerText('.lvlist'),a=await L();if(await p.locator('.lvlist [data-chk]').count()||await p.locator('.lvmo [data-chk]').count()!==1)return false;await hit(p,'[data-swap]');if(await L()===a)return false;await hit(p,'#snack button');if(await L()!==a)return false;await hit(p,'[data-ledit]');const n=await p.locator('.lvlist .lc').count();await hit(p,'[data-ldel]');if(await p.locator('.lvlist .lc').count()!==n)return false;await hit(p,'.shade.dyn [data-yes]');if(await p.locator('.lvlist .lc').count()!==n-1)return false;await hit(p,'#snack button');await hit(p,'[data-ledit]');const ok=await L()===a;await hit(p,'[data-tryend]');await hit(p,'.shade.dyn [data-yes]');await hit(p,'#menu [data-go="explore"]');return ok});
  await ck('여행 중 시험이 안 됨',async()=>{await hit(p,'#liveTab');await hit(p,'[data-trylive]');const n=[];for(const t of ['590','715','840','1000']){await hit(p,'[data-tryat="'+t+'"]');n.push(await p.innerText('.mocare'))}await hit(p,'[data-tryend]');await hit(p,'.shade.dyn [data-yes]');const gone=await p.locator('[data-trylive]').count();await hit(p,'#menu [data-go="explore"]');return new Set(n).size>=3&&gone===1});
  await ck('카드 아래 회색 막대',()=>E(()=>[...document.querySelectorAll('.rail2')].every(r=>getComputedStyle(r).scrollbarWidth==='none')));
  await ck('장소 카드 모양이 섞임',async()=>{await hit(p,'#menu [data-go="explore"]');return E(()=>[...document.querySelectorAll('.pcard')].every(c=>c.querySelector('.shot')&&c.querySelector('.ct')))});
  must(!bad.length,bad.join(', '))},
};
(async()=>{await new Promise(r=>server.listen(0,r));const PORT=server.address().port,PX=process.env.HTTPS_PROXY,b=await chromium.launch(PX?{proxy:{server:PX,bypass:'localhost'}}:{});let bad=0;const jobs=[];
 for(const phone of [true,false])for(const k of Object.keys(J))if(!process.argv[2]||k.includes(process.argv[2]))jobs.push([phone,k]);
 const run=async()=>{for(let j;j=jobs.shift();){const[phone,k]=j,c=await b.newContext({ignoreHTTPSErrors:!!PX,locale:'ko-KR',timezoneId:'Asia/Seoul',viewport:phone?{width:390,height:844}:{width:1360,height:860},isMobile:phone,hasTouch:phone}),p=await c.newPage(),err=[];p.phone=phone;p.on('pageerror',e=>err.push(e.message));
  try{await p.goto('http://localhost:'+PORT+'/index.html',{timeout:30000});await p.waitForTimeout(700);await J[k](p);must(!err.length,'화면 오류 '+err[0]);console.log('됨  ',phone?'휴대폰':'PC   ',k)}catch(e){bad++;console.log('안 됨',phone?'휴대폰':'PC   ',k,'=>',e.message.split('\n')[0]);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/'+(phone?'phone':'pc')+Object.keys(J).indexOf(k)+'.png'})}
  await c.close()}};
 await Promise.all([1,2,3,4].map(run));await b.close();server.close();console.log('여정',Object.keys(J).length*2,'걸림',bad);process.exitCode=bad?1:0})();
