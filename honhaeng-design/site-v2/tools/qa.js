// 자동 검사. 휴대폰과 PC의 모든 화면과 창을 열어 넘침, 깨진 사진, 흐린 글자, 작은 버튼, 겹친 버튼, 제목 간격, 쓰지 않기로 한 말, 오류를 찾는다.
// 실행: node tools/qa.js <그림을 넣을 폴더> [phone|pc|화면 이름,화면 이름]   걸린 것이 있으면 끝에 "걸림 N"이 나온다.
// 빨리 끝내려면 phone과 pc를 따로 동시에 실행한다. playwright가 깔려 있어야 한다.
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');const ROOT=path.dirname(__dirname),OUT=process.argv[2]||path.join(require('os').tmpdir(),'honhaeng-qa'),ONLY=process.argv[3];let PORT;
const TYPE={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webmanifest:'application/json'};
const server=http.createServer((q,r)=>{const f=path.join(ROOT,path.normalize(decodeURIComponent(q.url.split('?')[0])));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':(TYPE[f.split('.').pop()]||'application/octet-stream')+';charset=utf-8'});fs.createReadStream(f).pipe(r)});
// 여러 줄에 같은 버튼이 있는 것이 맞는 화면
const OK=[/^같은 버튼 \d+개 전체 보기/,/^같은 버튼 2개 [−＋]/,/^같은 버튼 \d+개 지도 크게 보기/,/^같은 버튼 3개 이 코스 넣기/,/^같은 버튼 \d+개 모두 보기/];
fs.mkdirSync(OUT,{recursive:true});
const day=o=>{const d=new Date();d.setDate(d.getDate()+o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const click=(p,s)=>p.locator(s).first().click({timeout:5000});
const seed=(p,o)=>p.evaluate(({o,d})=>{const S=window.__S;const V=window.HH_PLACES.filter(x=>x.region==='공주'&&x.photo);
 const id=n=>window.HH_PLACES.find(x=>x.name.startsWith(n)).id;let k=900;const E=(n,t,dd,v)=>({k:'e'+(++k),id:id(n),name:window.HH_PLACES.find(x=>x.name.startsWith(n)).name.replace(/\s*\[[^\]]*\]/g,''),t,d:dd,visit:v});
 const days=()=>[[E('공주 공산성',600,90,o.live),E('새이학가든',720,60),E('공주 무령왕릉과',840,90),E('국립공주박물관',930,90)],[E('진흥각',720,60),E('느리게 책방',800,60)]];
 S.saved=[id('공주 공산성'),id('새이학가든'),id('루치아의 뜰'),id('느리게 책방')];S.seenCoach=!o.tour;
 S.trips=[{name:'공주 1박 2일',date:d,cur:0,alts:o.alts?[{days:days()},{days:(()=>{const x=days();x[0][1]=E('진흥각',720,60);return x})()}]:[{days:days()}]}];S.trip=0;S.day=0;
 },{o,d:day(o.off??0)});
const go=(p,v)=>p.evaluate(v=>{const b=document.querySelector('#menu [data-go="'+v+'"]')||document.querySelector('[data-go="'+v+'"]');b.click()},v);
const J={
 home:async p=>{},homeWorry:async p=>{await click(p,'[data-worry="late"]')},
 region:async p=>{await go(p,'feed');await click(p,'[data-rgopen]')},
 pickSpin:async p=>{await click(p,'.shelf.pick .btn[data-draw]')},pickDone:async p=>{await click(p,'.shelf.pick .pcd');await p.waitForTimeout(3200)},pickMake:async p=>{await J.pickDone(p);await click(p,'.shelf.pick .btn[data-plan]')},
 homeSoon:async p=>{await seed(p,{off:5});await go(p,'feed');await go(p,'explore')},
 homePast:async p=>{await seed(p,{off:-4});await go(p,'feed');await go(p,'explore')},
 homeLive:async p=>{await seed(p,{live:true});await go(p,'feed');await go(p,'explore')},
 search:async p=>{await p.evaluate(()=>{const q=document.querySelector('#q');q.value='국밥';q.dispatchEvent(new Event('input',{bubbles:true}))})},
 searchNone:async p=>{await p.evaluate(()=>{const q=document.querySelector('#q');q.value='우주선';q.dispatchEvent(new Event('input',{bubbles:true}))})},
 feed:async p=>{await go(p,'feed')},courses:async p=>{await click(p,'.shelf [data-go="courses"]')},
 went:async p=>{await click(p,'.shelf [data-go="went"]')},wentOpen:async p=>{await click(p,'.shelf.went [data-went]')},
 courseSearch:async p=>{await click(p,'.shelf [data-go="courses"]');await p.fill('#cq','짬뽕')},
 course:async p=>{await p.evaluate(()=>{location.hash='c/k1'})},course2:async p=>{await p.evaluate(()=>{location.hash='c/hd5'})},
 food:async p=>{const i=await p.evaluate(()=>window.HH_PLACES.find(x=>x.name==='새이학가든').id);await p.evaluate(i=>{location.hash='p/'+i},i)},
 sight:async p=>{const i=await p.evaluate(()=>window.HH_PLACES.find(x=>x.name.startsWith('공주 공산성')).id);await p.evaluate(i=>{location.hash='p/'+i},i)},
 raw:async p=>{const i=await p.evaluate(()=>window.HH_PLACES.find(x=>x.name==='루치아의 뜰').id);await p.evaluate(i=>{location.hash='p/'+i},i)},
 train:async p=>{await click(p,'.bnr')},
 review:async p=>{await J.food(p);await p.waitForTimeout(300);await click(p,'[data-rvopen]')},
 bigmap:async p=>{await J.course(p);await p.waitForTimeout(600);await click(p,'#sheet .hmapx')},
 plan:async p=>{await seed(p,{off:5});await go(p,'canvas')},planEmpty:async p=>{await p.evaluate(()=>{window.__S.seenCoach=true});await go(p,'canvas')},
 tour:async p=>{await seed(p,{off:5,tour:true});await go(p,'canvas')},
 planEdit:async p=>{await J.plan(p);await click(p,'[data-ed],.ev1')},
 planAdd:async p=>{await J.plan(p);await click(p,'[data-mopen],[data-add]')},
 planDialog:async p=>{await seed(p,{off:5});await J.sight(p);await p.waitForTimeout(300);await click(p,'#sheet [data-plan], #sheet .btn.line')},
 compare:async p=>{await seed(p,{off:5,alts:true});await go(p,'canvas');await click(p,'[data-cmp]')},
 altCopy:async p=>{await J.plan(p);await click(p,'[data-altcopy]')},newTrip:async p=>{await J.plan(p);await click(p,'[data-tpick]');await click(p,'[data-newtrip]')},
 tripMenu:async p=>{await J.plan(p);await click(p,'[data-tmenu]')},
 planNight:async p=>{await seed(p,{});await p.evaluate(()=>{const S=window.__S,t=S.trips[S.trip],d=t.alts[t.cur].days[0];d[d.length-1].t=1080;d[d.length-2].t=1000});await go(p,'canvas')},liveDusk:async p=>{await J.liveTry(p);await click(p,'[data-tryk="dusk"]')},liveEdit:async p=>{await J.liveTry(p);await click(p,'[data-ledit]')},liveNone:async p=>{await go(p,'live')},liveTry:async p=>{await go(p,'live');await click(p,'[data-trylive]')},liveNight:async p=>{await J.liveTry(p);await click(p,'[data-tryk="night"]')},live:async p=>{await seed(p,{live:true});await go(p,'feed');await p.evaluate(()=>document.querySelector('#liveTab').click())},
 liveEnd:async p=>{await J.live(p);await click(p,'[data-wrap]')},arrive:async p=>{await J.liveEnd(p);await click(p,'[data-arrive]')},
 planEmpty:async p=>{await p.evaluate(()=>{window.__S.seenCoach=true});await go(p,'canvas')},planAway:async p=>{await seed(p,{});await p.evaluate(()=>{window.__S.saved.push(window.HH_PLACES.find(x=>x.name.startsWith('하동 화개장터')).id)});await go(p,'canvas');if(await p.locator('.fother [data-add]').count())await click(p,'.fother [data-add]')},planSel:async p=>{await seed(p,{});await go(p,'canvas');if(await p.locator('.ev1').count())await p.locator('.ev1').nth(1).click()},planUntil:async p=>{await J.planNight(p);await click(p,'[data-until="sun"]')},planSpare:async p=>{await seed(p,{});await go(p,'canvas');if(await p.locator('[data-spare]').count())await click(p,'[data-spare]')},liveTodo:async p=>{await J.live(p);await click(p,'[data-todo="open"]');await click(p,'[data-todo="done"]')},homeLate:async p=>{await p.evaluate(()=>{location.hash='w/late'})},
 license:async p=>{await p.goto('http://localhost:'+PORT+'/license.html?v=2-테스트')},licenseQ:async p=>{await J.license(p);await click(p,'.btn')},licenseEnd:async p=>{await J.licenseQ(p);for(let i=0;i<10;i++){await click(p,'[data-k="1"]');await p.waitForTimeout(300)}},licenseSend:async p=>{await J.licenseEnd(p);await p.waitForTimeout(600);await click(p,'[data-s]');await p.waitForTimeout(900)},
 record:async p=>{await J.liveEnd(p);await click(p,'[data-record]')},
 my:async p=>{await seed(p,{off:5});await p.evaluate(()=>document.querySelector('#who').click())},
 myTrip:async p=>{await J.my(p);await click(p,'[data-mytab="trip"]')},myReview:async p=>{await J.my(p);await click(p,'[data-mytab="review"]')},
 trip:async p=>{await J.myTrip(p);await click(p,'.trip .tbody')},reset:async p=>{await J.my(p);await click(p,'[data-reset]')},
};
const measure=()=>{const out=[],vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width&&r.height&&c.visibility!=='hidden'&&c.opacity!=='0'};
 const W=document.documentElement.clientWidth;if(document.documentElement.scrollWidth>W+1)out.push('가로 넘침 '+document.documentElement.scrollWidth);
 document.querySelectorAll('img').forEach(i=>{if(vis(i)&&i.getAttribute('src')&&i.complete&&!i.naturalWidth)out.push('깨진 사진 '+i.src.slice(-40))});
 const scope=document.querySelector('.shade.dyn')||document.querySelector('#drawer')||(document.querySelector('#sheetwrap.on')?document.querySelector('#sheet'):document.querySelector('.app')||document.body);
 const seen={};scope.querySelectorAll('button,a,h1,h2,h3,b,small,span,p').forEach(e=>{if(!vis(e)||e.closest('.leaflet-container,.hmapi,.bmb,svg,.demo'))return;const c=getComputedStyle(e),r=e.getBoundingClientRect();
  const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!own)return;const t=e.textContent.trim();
  if(e.scrollWidth>e.clientWidth+2&&c.overflow!=='visible'&&c.textOverflow!=='ellipsis')out.push('글자 잘림 '+t.slice(0,24));
  const rail=e.closest('.rail2,.hand,.hrail,.regions,.bml,.tscroll,.cmp2,.meta');if(!rail&&(r.right>W+2||r.left<-2))out.push('화면 밖 '+t.slice(0,24));
  const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);let b=e,bgc=null,img=false;while(b&&!bgc){const k=getComputedStyle(b),v=rgb(k.backgroundColor);if(k.backgroundImage!=='none'||b.matches('.pimg,.trip.ph,.bnr,.adb')){img=true;break}if(v.length<4||v[3]>.5)bgc=v;b=b.parentElement}
  if(bgc&&!img){const L=v=>{const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(v[0])+.7152*f(v[1])+.0722*f(v[2])};const a=L(rgb(c.color)),d=L(bgc),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(k<3&&!e.disabled&&!e.closest('[disabled],[aria-hidden]'))out.push('흐린 글자 '+k.toFixed(1)+' '+t.slice(0,24))}
  if(e.matches('button,a')){const k=t;if(!e.closest('.rail2,.xp,.wgrid,.stops,.lvlist,.pkstops,.pane,.mlist,.drl,.vcmp,.rglist,.mygrid,.lvalt,.swapbox,.menu,#menu')){seen[k]=(seen[k]||0)+1}
   if(innerWidth<700&&r.height<28&&!e.closest('p,.leaflet-container,.hmapi,.bmb')&&getComputedStyle(e,'::after').position!=='absolute')out.push('작은 버튼 '+Math.round(r.height)+' '+t.slice(0,20))}});
 Object.keys(seen).forEach(k=>{if(seen[k]>1)out.push('같은 버튼 '+seen[k]+'개 '+k.slice(0,24))});
 /* 제목 위와 아래 간격 */
 const gaps=[];scope.querySelectorAll('h2,h3,.dayh').forEach(h=>{if(!vis(h))return;let s=h.closest('.shead2,.rhead2')||h;const r=s.getBoundingClientRect(),n=s.nextElementSibling;let pb=null,q=s;while(q&&q!==scope&&pb===null){let v=q.previousElementSibling;while(v&&!v.getBoundingClientRect().height)v=v.previousElementSibling;if(v)pb=v.getBoundingClientRect().bottom;q=q.parentElement}
  if(n&&pb!==null){const up=Math.round(r.top-pb),dn=Math.round(n.getBoundingClientRect().top-r.bottom);if(up>=0&&dn>=0)gaps.push([h.textContent.trim().slice(0,14),up,dn])}});
 const T=scope.innerText,ban=(T.match(/·|undefined|NaN|null|\[object|차편 확인|확인 필요|영업 중인|\b(1[3-9]|2[0-4]):\d\d까지/g)||[]);if(ban.length)out.push('쓰지 않기로 한 말 '+[...new Set(ban)].join(' '));
 return{out:[...new Set(out)],gaps}};
(async()=>{await new Promise(r=>server.listen(0,r));PORT=server.address().port;const PX=process.env.HTTPS_PROXY;const br=await chromium.launch(PX?{proxy:{server:PX,bypass:'localhost'}}:{});const rep={};
 const jobs=[];for(const dv of ['phone','pc'])for(const k of Object.keys(J))if(!ONLY||ONLY.split(',').includes(k)||ONLY===dv)jobs.push([dv,k]);
 const run=async()=>{for(let j;j=jobs.shift();){const[dv,k]=j,phone=dv==='phone',id=dv+'-'+k;const c=await br.newContext({ignoreHTTPSErrors:!!PX,locale:'ko-KR',timezoneId:'Asia/Seoul',viewport:phone?{width:390,height:844}:{width:1360,height:860},isMobile:phone,hasTouch:phone});
  const p=await c.newPage(),err=[];p.on('pageerror',e=>err.push('오류 '+e.message.slice(0,120)));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load/.test(m.text()))err.push('콘솔 '+m.text().slice(0,100))});p.on('response',r=>{if(r.status()>=400)err.push(r.status()+' '+r.url().slice(-60))});
  try{await p.goto('http://localhost:'+PORT+'/index.html',{waitUntil:'load',timeout:30000});await p.waitForTimeout(400);await J[k](p);await p.waitForTimeout(900);
   const m=await p.evaluate(measure);rep[id]={out:m.out.concat(err),gaps:m.gaps,text:await p.evaluate(()=>(document.querySelector('.shade.dyn')||document.querySelector('#drawer')||(document.querySelector('#sheetwrap.on')?document.querySelector('#sheet'):document.body)).innerText)};
   const inner=await p.evaluate(()=>!!document.querySelector('#sheetwrap.on')&&!document.querySelector('.shade.dyn'));
   if(inner){const h=await p.evaluate(()=>{const s=document.querySelector('#sheet .mwrap')||document.querySelector('#sheet');return s.scrollHeight});await p.screenshot({path:OUT+'/'+id+'.png'});await p.setViewportSize({width:phone?390:1360,height:Math.min(3600,Math.max(860,h+(phone?0:80)))});await p.waitForTimeout(500);await p.screenshot({path:OUT+'/'+id+'-full.png'})}
   else await p.screenshot({path:OUT+'/'+id+'.png',fullPage:!await p.evaluate(()=>!!document.querySelector('.shade.dyn,#drawer,#tour'))});
  }catch(e){rep[id]={out:err.concat('실패 '+e.message.split('\n')[0].slice(0,140)),gaps:[]}}
  await c.close()}};
 await Promise.all(Array.from({length:+(process.env.N||5)},run));await br.close();fs.writeFileSync(OUT+'/report-'+(ONLY||'all').slice(0,40)+'.json',JSON.stringify(rep,null,1));
 let bad=0;for(const k of Object.keys(rep).sort()){const r=rep[k].out.filter(t=>!OK.some(o=>o.test(t)));
  /* 제목은 위보다 아래가 좁아야 한다 */
  rep[k].gaps.forEach(([t,u,d])=>{if(d>18||(u>12&&d>=u))r.push('제목 간격 위 '+u+' 아래 '+d+' '+t)});
  if(r.length){bad+=r.length;console.log(k,'|',r.join(' | '))}}
 console.log('화면',Object.keys(rep).length,'걸림',bad);server.close();process.exitCode=bad?1:0})();
