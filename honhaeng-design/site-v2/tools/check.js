// 코스와 제목 검사. 실행: node tools/check.js (걸린 것이 있으면 종료 코드 1)
const path=require('path'),root=path.dirname(__dirname);global.window={};
require(root+'/data.js');require(root+'/courses.js');
const fs=require('fs');fs.readdirSync(root).filter(f=>/^courses-.+\.js$/.test(f)).sort().forEach(f=>require(root+'/'+f));
const only=process.argv[2];   // 지역 이름을 주면 그 지역만 검사
const P=window.HH_PLACES,C=window.HH_COURSES,byName=n=>P.find(p=>p.name===n);
const km=(a,b)=>{const r=Math.PI/180,x=(b.lng-a.lng)*r*Math.cos((a.lat+b.lat)*r/2),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371};
const AT={am:10,lunch:12,pm:14,dinner:18};
let bad=0,titles=new Set();
for(const c of C){
 if(only&&c.region!==only)continue;
 const err=[],warn=[];
 if(c.title.length>36)err.push('제목이 36자를 넘음 '+c.title.length);
 if(!c.title.includes(c.region))err.push('제목에 지역 이름 없음');
 if(/[?？!·]|\p{Extended_Pictographic}/u.test(c.title))err.push('제목에 질문, 느낌표, 이모지, 가운데 점');
 if(titles.has(c.title))err.push('제목 중복');titles.add(c.title);
 const all=c.days.flat().map(s=>byName(s[0])).filter(Boolean);
 const words=all.flatMap(p=>(p.name+' '+p.menu).split(/[^가-힣A-Za-z0-9]+/)).concat(c.days.flat().flatMap(s=>s[2].split(/[^가-힣A-Za-z0-9]+/))).filter(w=>w.length>=2&&w!==c.region);
 if(!words.some(w=>c.title.includes(w.slice(0,Math.max(2,Math.min(w.length,3))))))err.push('제목에 실제 장소나 메뉴 이름이 없음');
 const ids=c.days.flat().map(s=>s[0]);if(new Set(ids).size!==ids.length)err.push('같은 장소가 두 번');
 const dayBad=[[],[],[],[],[],[],[]];
 c.days.forEach((d,i)=>{
  const dn=(i+1)+'일차 ';
  const last=i===c.days.length-1&&c.days.length>1;
  if(d.length>5||d.length<(last?2:3))err.push(dn+'장소 '+d.length+'곳(3~5곳, 마지막 날은 2곳 가능)');
  if(c.days.length>1&&!last&&!d.some(s=>s[1]==='dinner'))err.push(dn+'저녁 없음(여행 첫날과 둘째 날은 저녁 필요)');
  const order=['am','lunch','pm','dinner'];if(d.some((s,k)=>k&&order.indexOf(s[1])<order.indexOf(d[k-1][1])))err.push(dn+'때 순서가 뒤바뀜');
  for(const s of d){const p=byName(s[0]);if(!p)continue;
   if(p.region!==c.region)err.push(dn+s[0]+' 다른 지역');
   if(p.cat==='레저'||p.cat==='축제')err.push(dn+s[0]+' 캠핑장, 체험장, 축제는 넣지 않음');
   if((s[1]==='lunch'||s[1]==='dinner')&&!['음식점','시장','카페','간식'].includes(p.cat))err.push(dn+s[0]+' 식사 칸에 식당이 아님');}
  const pts=d.map(s=>byName(s[0])).filter(Boolean),ccw=(a,b,c)=>(c.lat-a.lat)*(b.lng-a.lng)-(b.lat-a.lat)*(c.lng-a.lng);
  for(let a=0;a<pts.length-1;a++)for(let b=a+2;b<pts.length-1;b++)if(ccw(pts[a],pts[a+1],pts[b])*ccw(pts[a],pts[a+1],pts[b+1])<0&&ccw(pts[b],pts[b+1],pts[a])*ccw(pts[b],pts[b+1],pts[a+1])<0)warn.push(dn+'동선이 엇갈림');
  if(!d.some(s=>s[1]==='lunch'))err.push(dn+'점심 없음');
  let t=10,prev=null;
  for(const [name,slot,hook] of d){
   const p=byName(name);if(!p){err.push(dn+'자료에 없는 장소 '+name);continue}
   if(hook.includes('·')||hook.length>40)err.push(dn+name+' 소개 40자 초과 또는 가운데 점');
   if(prev&&km(prev,p)>1.5)warn.push(dn+prev.name+' → '+name+' '+km(prev,p).toFixed(1)+'km');
   prev=p;t=Math.max(t,AT[slot]);
   if(!p.hs)warn.push(dn+name+' 영업시간 자동 해석 못 함');
   else for(let w=0;w<7;w++){const day=(w+i)%7,h=p.rest.includes(day)?0:p.hs.w[day];if(!h||t<h[0]||t>=h[1])dayBad[w].push(name)}
   t+=slot==='lunch'||slot==='dinner'?1:1.5;
  }
 });
 const ok='일월화수목금토'.split('').filter((_,w)=>!dayBad[w].length);
 if(!ok.length)err.push('어느 요일에 출발해도 닫힌 곳이 있음: '+[...new Set(dayBad.flat())].join(', '));
 if(warn.some(w=>w.includes('km'))&&!c.ride)err.push('1.5km를 넘는 구간이 있는데 차편 표시 없음');
 if(err.length)bad++;
 console.log(c.id,err.length?'걸림':'통과',c.title,'| 출발 가능 요일:',ok.join('')||'없음');
 err.forEach(e=>console.log('   ✗',e));warn.forEach(e=>console.log('   △',e));
}
/* 뽑기 카드: 코스마다 하나씩, 단서의 낱말은 그 코스의 문장에 있어야 한다 */
{require(root+'/cards.js');const K=window.HH_CARDS;for(const c of C){const k=K[c.id],t=[c.title,c.why,...c.days.flat().flatMap(s=>[s[0],s[2],(byName(s[0])||{}).menu||''])].join(' ').replace(/\s/g,'');if(!k||!window.HH_CARDART[k[0]]){bad++;console.log('뽑기 카드 없음',c.id);continue}
 const no=k.slice(1).join(' ').split(' ').filter(w=>w.length>1&&!t.includes(w));if(no.length){bad++;console.log('단서 근거 없음',c.id,no.join(', '))}if(k.slice(1).join('').includes(c.region)){bad++;console.log('단서에 지역 이름',c.id)}}console.log('뽑기 카드 '+Object.keys(K).length+'장 확인')}
/* 색 규칙: 화면은 무채색, 연두(라임)는 '지금 여기'(지금 화면, 고른 것, 지금 할 일)에만, 나머지 색은 그림에만 */
{const css=['index.html','design.css'].map(f=>require('fs').readFileSync(require('path').join(__dirname,'..',f),'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g,''),pic=[],n={};
 for(const m of css.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)){let h=m[1].toUpperCase();if(h.length===3)h=h.replace(/./g,'$&$&');const v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));if(Math.max(...v)-Math.min(...v)>24)n[h]=(n[h]||0)+1}
 const odd=Object.keys(n).filter(h=>!pic.includes(h)&&!(h==='BCFD93'&&n[h]===1)),where=['.cback','.pcd.hot','.pcd.mine','.pcd:hover','.lvstep i.now','.lvmo .btn[data-chk]','.hpin.next','.lc.next .lst','.menu button.on','.dr .chip.on','.mdays button.on','.until button.on','.mday .btn.on','.kinds button.on','.lvtry div button.on','button[data-alt].on','.ev1.sel','.pc.sel','.rgs .on span','.rglist button.on'];
 for(const m of css.matchAll(/([^{}]+)\{[^{}]*var\(--now\)/g))for(const one of m[1].split(','))if(!where.some(w=>one.includes(w)))odd.push('연두: '+one.trim());
 if(odd.length){bad++;console.log('색 규칙 걸림:',odd.join(', '))}else console.log('색 규칙 통과')}
console.log('코스',C.length,'걸림',bad);process.exit(bad?1:0);
