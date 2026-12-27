// 코스와 제목 검사. 실행: node tools/check.js (걸린 것이 있으면 종료 코드 1)
const path=require('path'),root=path.dirname(__dirname);global.window={};
require(root+'/data.js');require(root+'/courses.js');
const P=window.HH_PLACES,C=window.HH_COURSES,byName=n=>P.find(p=>p.name===n);
const km=(a,b)=>{const r=Math.PI/180,x=(b.lng-a.lng)*r*Math.cos((a.lat+b.lat)*r/2),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371};
const AT={am:10,lunch:12,pm:14,dinner:18};
let bad=0,titles=new Set();
for(const c of C){
 const err=[],warn=[];
 if(c.title.length>36)err.push('제목이 36자를 넘음 '+c.title.length);
 if(!c.title.includes(c.region))err.push('제목에 지역 이름 없음');
 if(/[?？!·]|\p{Extended_Pictographic}/u.test(c.title))err.push('제목에 질문, 느낌표, 이모지, 가운데 점');
 if(titles.has(c.title))err.push('제목 중복');titles.add(c.title);
 const dayBad=[[],[],[],[],[],[],[]];
 c.days.forEach((d,i)=>{
  const dn=(i+1)+'일차 ';
  if(d.length<3||d.length>5)err.push(dn+'장소 '+d.length+'곳(3~5곳)');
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
console.log('코스',C.length,'걸림',bad);process.exit(bad?1:0);
