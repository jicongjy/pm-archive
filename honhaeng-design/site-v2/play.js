/* 혼행면허증과 여행 영수증 그림, 이미지 저장. index.html과 license.html이 함께 쓴다 */
window.HHPlay=(()=>{'use strict';
const FF='"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
const PREVIEW=!!window.HHP_PREVIEW;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const now=()=>new Date(),two=n=>String(n).padStart(2,'0');
const ymd=(d=now(),s='. ')=>[d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join(s)+(s==='. '?'.':'');
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const fontsFor=t=>Promise.race([Promise.all([400,800].map(w=>document.fonts.load(`${w} 40px "Pretendard Variable"`,t).catch(()=>0))),new Promise(r=>setTimeout(r,2500))]);
/* 캔버스 글자 */
function put(x,t,px,py,{s=30,w=700,c='#161616',a='left',ls=-.03,max=0}={}){x.save();x.fillStyle=c;x.textAlign=a;x.textBaseline='alphabetic';let z=s;const f=()=>{x.font=`${w} ${z}px ${FF}`;if('letterSpacing' in x)x.letterSpacing=(ls*z).toFixed(2)+'px'};f();while(max&&x.measureText(t).width>max&&z>10){z-=1;f()}x.fillText(t,px,py);const m=x.measureText(t).width;x.restore();return m}
function lines(x,t,max,s,w=700,ls=-.03){x.save();x.font=`${w} ${s}px ${FF}`;if('letterSpacing' in x)x.letterSpacing=(ls*s).toFixed(2)+'px';const out=[];let l='';for(const k of t.split(' ')){const n=l?l+' '+k:k;if(l&&x.measureText(n).width>max){out.push(l);l=k}else l=n}out.push(l);x.restore();return out}
/* 해시 난수: 같은 씨앗은 늘 같은 모양 */
const rnd=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* 종이 결 */
function grain(x,w,h,n=10,seed=7){const d=x.getImageData(0,0,w,h),r=rnd(seed),a=d.data;for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const k=(r()-.5)*n;a[i]+=k;a[i+1]+=k;a[i+2]+=k}x.putImageData(d,0,0)}
/* 도장 */
function seal(x,cx,cy,r,a,b,rot=-.18){const[c,k]=cv(r*2+20,r*2+20),m=r+10;k.strokeStyle='#161616';k.lineWidth=r*.075;k.beginPath();k.arc(m,m,r,0,7);k.stroke();k.lineWidth=r*.03;k.beginPath();k.arc(m,m,r*.84,0,7);k.stroke();
 put(k,a,m,m+r*.02,{s:r*.56,w:900,a:'center',ls:-.02,max:r*1.5});put(k,b,m,m+r*.42,{s:r*.24,w:700,a:'center',max:r*1.3});
 k.globalCompositeOperation='destination-out';const q=rnd(cx|0);for(let i=0;i<r*7;i++){k.globalAlpha=q()*.8;k.beginPath();k.arc(q()*2*m,q()*2*m,q()*r*.022+.4,0,7);k.fill()}
 x.save();x.translate(cx,cy);x.rotate(rot);x.globalAlpha=.88;x.globalCompositeOperation='multiply';x.drawImage(c,-m,-m);x.restore()}
/* 사진 고르기 */
const pick=cb=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=()=>{const f=i.files[0];if(!f)return;const u=URL.createObjectURL(f),m=new Image;m.onload=()=>{const k=Math.min(1,1600/Math.max(m.width,m.height)),[c,x]=cv(m.width*k|0,m.height*k|0);x.drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);cb(c)};m.onerror=()=>{URL.revokeObjectURL(u);cb(null)};m.src=u};i.click()};
const cover=(x,m,dx,dy,w,h,fy=.5)=>{const k=Math.max(w/m.width,h/m.height),sw=w/k,sh=h/k;x.drawImage(m,(m.width-sw)/2,(m.height-sh)*fy,sw,sh,dx,dy,w,h)};
/* 흑백 인화 느낌 */
function develop(x,X,Y,w,h,{g=22,lift=18,seed=3}={}){const d=x.getImageData(X,Y,w,h),a=d.data,r=rnd(seed);for(let i=0,p=0;i<a.length;i+=4,p++){let v=(a[i]*.3+a[i+1]*.59+a[i+2]*.11)/255;v=v<.5?2*v*v*.86+v*.14:1-(2*(1-v)*(1-v)*.86+(1-v)*.14);const px=p%w/w-.5,py=(p/w|0)/h-.5;v*=1-(px*px+py*py)*.62;v=lift+v*(238-lift)+(r()-.5)*g;a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,X,Y)}
/* 로고: assets/logo.svg를 원하는 색으로 그린다. 못 불러오면 글자로 쓴다 */
const logoImg=new Image;logoImg.src='assets/logo.svg';
function brand(x,px,y,h,color,right){if(!logoImg.complete||!logoImg.naturalWidth)return put(x,'혼행',px,y,{s:h,w:900,c:color,ls:-.06,a:right?'right':'left'});const w=Math.round(h*logoImg.naturalWidth/logoImg.naturalHeight),[c,k]=cv(w,h);k.drawImage(logoImg,0,0,w,h);k.globalCompositeOperation='source-in';k.fillStyle=color;k.fillRect(0,0,w,h);x.drawImage(c,right?px-w:px,y-h*.86)}
/* 세로형 공유 이미지. H 1350은 피드, 1920은 스토리 */
function poster(o,{head,sub='',bg='#DEDEDB',ink='#161616',rot=-.025,wide=900,H=1350}){const[c,x]=cv(1080,H),pad=H>1600?210:0;x.fillStyle=bg;x.fillRect(0,0,1080,H);
 let y=128+pad;for(const l of lines(x,head,940,84,900,-.06)){put(x,l,70,y,{s:84,w:900,c:ink,ls:-.06});y+=94}
 if(sub)put(x,sub,72,y-22,{s:34,w:500,c:ink,max:930});y+=sub?26:-34;
 const room=H-114-pad-y,k=Math.min(wide/o.width,room/o.height),w=o.width*k,h=o.height*k;x.save();x.translate(540,y+room/2);x.rotate(rot);x.shadowColor='rgba(0,0,0,.34)';x.shadowBlur=44;x.shadowOffsetY=22;x.drawImage(o,-w/2,-h/2,w,h);x.restore();
 brand(x,70,H-46-pad,44,ink);put(x,'혼자 떠나는 소도시 여행',1010,H-46-pad,{s:26,w:500,c:ink,a:'right'});return c}
const claudeSave=window.claude?.use?window.claude.use('downloads').catch(()=>null):Promise.resolve(null);
async function toClip(btn,t){const o=btn.textContent;let ok=true;try{await navigator.clipboard.writeText(t)}catch{ok=false;const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';(btn.closest('dialog')||document.body).append(a);a.select();try{ok=document.execCommand('copy')}catch{}a.remove()}btn.textContent=ok?'복사했어요':'복사하지 못했어요';setTimeout(()=>btn.textContent=o,1600)}
async function save(c,name){const blob=await new Promise(r=>c.toBlob(r,'image/png')),s=PREVIEW&&await Promise.race([claudeSave,new Promise(r=>setTimeout(()=>r(null),1500))]);if(s)return s.save({filename:name+'.png',data:blob});const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),9000)}
/* 저장 창 */
const CSS=`.hhp{border:0;padding:0;width:min(420px,calc(100vw - 32px));max-height:calc(100dvh - 32px);border-radius:20px;background:#fff;color:#161616;font-family:${FF};word-break:keep-all;overflow:auto}
.hhp::backdrop{background:rgba(0,0,0,.72)}.hhp>div{padding:16px}.hhp img{display:block;width:auto;max-width:100%;max-height:56dvh;margin:0 auto;border-radius:10px}
.hhp button{display:block;width:100%;min-height:50px;margin-top:8px;border:0;border-radius:12px;background:#161616;color:#fff;font:600 16px ${FF};cursor:pointer}
.hhp button.s{background:#fff;color:#161616;box-shadow:inset 0 0 0 1.5px #161616}.hhp button.x{min-height:44px;margin-top:4px;background:none;color:#5f5f5c;text-decoration:underline;text-underline-offset:4px;font-weight:500}
.hhp p{margin:12px 0 0;font-size:14px;line-height:1.6;color:#5f5f5c}.hhp button:focus-visible{outline:3px solid #8a8a86;outline-offset:2px}`;
/* url: 함께 보낼 주소, done: 저장이나 보내기를 눌렀을 때 */
async function share({make,name,text,url='',done=()=>{}}){
 if(!document.getElementById('hhp-css')){const s=document.createElement('style');s.id='hhp-css';s.textContent=CSS;document.head.append(s)}
 const d=document.createElement('dialog'),q=s=>d.querySelector(s);d.className='hhp';d.setAttribute('aria-label','이미지 저장과 보내기');d.innerHTML='<div><p>이미지를 만들고 있어요</p></div>';document.body.append(d);d.showModal();d.onclose=()=>d.remove();d.onclick=e=>{if(e.target===d)d.close()};
 let c;try{c=await make()}catch{q('div').innerHTML='<p>이미지를 만들지 못했어요. 닫고 다시 눌러 주세요.</p><button data-x>닫기</button>';q('[data-x]').onclick=()=>d.close();return}
 const blob=await new Promise(r=>c.toBlob(r,'image/png')),file=new File([blob],name+'.png',{type:'image/png'});if(PREVIEW)url='';const full=url?text+'\n'+url:text,can=!PREVIEW&&navigator.canShare?.({files:[file]});
 q('div').innerHTML=`<img alt="저장할 이미지 미리보기" src="${c.toDataURL('image/png')}">${can?'<button data-s>친구에게 보내기</button>':''}<button class="${can?'s':''}" data-d>이미지 저장</button><button class="s" data-c>${url?'문구와 링크 복사':'문구 복사'}</button><p data-m>저장이 안 되면 이미지를 길게 눌러 주세요.</p><button class="x" data-x>닫기</button>`;
 if(can)q('[data-s]').onclick=()=>{done('send');navigator.share({files:[file],text:full}).catch(()=>{})};
 q('[data-d]').onclick=()=>{done('save');save(c,name).catch(()=>{q('[data-m]').textContent='저장하지 않았어요. 이미지를 길게 눌러 저장할 수도 있어요.'})};
 q('[data-c]').onclick=e=>{done('copy');toClip(e.currentTarget,full)};q('[data-x]').onclick=()=>d.close()}
/* 면허시험 문제: [장면, 질문, [[답, 점수]...], 면허 조건] */
const QZ=[
['국밥집, 낮 12시 30분','“몇 분이세요?”',[['손가락 하나를 자신 있게 편다',2],['“아… 한 명이요” 하고 작게 말한다',1],['전화 온 척하며 나온다',0]],'국밥집 입구에서 심호흡할 것'],
['카페, 남은 자리는 4인석뿐','앉을까, 말까',[['앉는다. 빈자리는 빈자리다',2],['앉긴 앉는데 계속 문 쪽을 본다',1],['산책하러 나온 셈 친다',0]],'4인석 앞에서 서행할 것'],
['고깃집, “2인분부터 돼요”','나는 한 명인데',[['“그럼 2인분 주세요”',2],['1인분 되는 집을 찾아 나선다',1],['편의점 삼각김밥도 고기는 고기다',0]],'불판 앞에서는 동승자 필요'],
['전망대, 내 앞에 커플 다섯 쌍','사진은 어떻게 할까',[['다섯 번째 커플에게 부탁한다',2],['풍경만 찍고 내 그림자를 넣는다',1],['눈에만 담고 내려온다',0]],'전망대에서 사진 부탁 연습 중'],
['밤 8시, 처음 온 소도시','불 켜진 가게가 딱 하나',[['들어가서 앉는다',2],['메뉴판만 읽고 지나간다',1],['숙소에서 컵라면 물을 올린다',0]],'해 지면 컵라면 의존 주의'],
['호텔 조식, 단체 손님 한가운데','빈자리는 딱 하나',[['앉아서 달걀을 세 개 먹는다',2],['접시를 들고 두 바퀴 돈 뒤 앉는다',1],['커피만 들고 방으로 간다',0]],'조식당 두 바퀴 이상 돌지 말 것'],
['여행 첫날, 비가 온다','야외 일정이 전부 취소됐다',[['잘됐다. 어차피 계획은 없었다',2],['카페에서 계획을 새로 짠다',1],['집에 가는 표를 검색한다',0]],'비 오는 날 귀가 본능 주의'],
['식당 사장님의 질문','“친구는 언제 와요?”',[['“안 와요. 반찬 더 주세요”',2],['“오늘은 저 혼자예요”',1],['“좀 늦나 봐요” 하고 2인분을 먹는다',0]],'사장님 질문 구간에서 서행할 것'],
['영화관 정중앙, 양옆이 다 커플','팔걸이는 누구 것일까',[['두 개 다 내 것이다',2],['하나만 조심스럽게 쓴다',1],['무릎 위에 손을 모은다',0]],'팔걸이는 하나까지만 사용 가능'],
['집에 돌아온 다음 날','“누구랑 갔다 왔어?”',[['“나랑”',2],['“혼자. 근데 진짜 좋았어”',1],['“어, 그냥 아는 사람”',0]],'안부 질문 앞에서 우회 가능']];
const GR=[['연습면허','옆자리에 가방을 앉히면 마음이 놓이는 사람'],['2종 보통','가 본 길이라면 혼자서도 잘 가는 사람'],['1종 보통','웬만한 곳은 혼자 들어가 앉는 사람'],['1종 대형','2인분도, 4인석도 혼자 모는 사람']];
const gradeOf=s=>s>=17?3:s>=12?2:s>=6?1:0;
async function licCard({g,cond,nick,pic,no}){await fontsFor('혼행면허증'+nick+cond+GR[g].join(''));const W=1000,H=630,[c,x]=cv(W,H);
 x.beginPath();x.roundRect(0,0,W,H,38);x.clip();x.fillStyle='#F1F0EC';x.fillRect(0,0,W,H);
 x.lineWidth=1.1;for(let k=0;k<46;k++){x.strokeStyle=k%2?'rgba(0,0,0,.085)':'rgba(0,0,0,.05)';x.beginPath();for(let i=0;i<=W;i+=8){const y=H/2+Math.sin(i/92+k*.17)*(40+k*5.4)+Math.cos(i/37+k*.4)*16;i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke()}
 x.fillStyle='#161616';x.fillRect(0,0,W,92);put(x,'혼행면허증',40,62,{s:44,w:850,c:'#fff',ls:.02});put(x,'나 홀로 이동 및 식사 허가',W-40,58,{s:25,w:500,c:'#C9C9C5',a:'right'});
 const px=40,py=126,pw=262,ph=344;x.save();x.beginPath();x.rect(px,py,pw,ph);x.clip();
 if(pic){const[t,k]=cv(pw,ph);cover(k,pic,0,0,pw,ph,.3);develop(k,0,0,pw,ph,{g:12});x.drawImage(t,px,py)}
 else{x.fillStyle='#CFCFCA';x.fillRect(px,py,pw,ph);x.fillStyle='#161616';x.beginPath();x.ellipse(px+pw/2,py+ph+40,128,150,0,0,7);x.fill();x.beginPath();x.arc(px+pw/2,py+142,66,0,7);x.fillStyle='#F1F0EC';x.fill();x.lineWidth=20;x.strokeStyle='#161616';x.stroke();x.fillStyle='#161616';x.beginPath();x.roundRect(px+pw/2-52,py+30,104,22,11);x.fill()}
 x.restore();
 put(x,GR[g][0],334,214,{s:94,w:900,ls:-.07});
 const R=[['번호',no],['별명',nick],['발급',ymd()],['조건',cond]];R.forEach(([a,b],i)=>{const y=278+i*51;put(x,a,336,y,{s:27,w:500,c:'#6a6a66'});if(i<3)put(x,b,420,y,{s:32,w:750,max:330});else lines(x,b,540,32,750).slice(0,2).forEach((l,j)=>put(x,l,420,y+j*40,{s:32,w:750}))});
 x.strokeStyle='#161616';x.lineWidth=2;x.beginPath();x.moveTo(40,506);x.lineTo(960,506);x.stroke();
 put(x,GR[g][1],40,556,{s:33,w:750,max:720});put(x,'재미로 만든 카드예요. 신분증으로 쓸 수 없어요.',40,597,{s:22,w:400,c:'#6a6a66'});
 seal(x,872,212,78,'합격','혼행시험장');grain(x,W,H,7);
 const l=x.createLinearGradient(0,0,W,H);l.addColorStop(.3,'rgba(255,255,255,0)');l.addColorStop(.42,'rgba(255,255,255,.42)');l.addColorStop(.47,'rgba(255,255,255,.1)');l.addColorStop(.54,'rgba(255,255,255,0)');x.fillStyle=l;x.fillRect(0,0,W,H);return c}
/* 여행 영수증: 실제 감열 프린터처럼 가로 384점 흑백으로 찍어요.
   blocks는 [[이름, 값]...] 묶음, total은 크게 찍을 줄 */
async function receipt({title,sub,date,blocks,total,change,foot,seed=1}){const all=[title,sub,...blocks.flat(2),...total,...change,...foot].join('');await fontsFor(all);
 const W=384,M=22,n=blocks.flat().length,[c,x]=cv(W,560+n*33+blocks.length*24);x.fillStyle='#fff';x.fillRect(0,0,W,c.height);let y=62;const K={c:'#000'},row=(a,b,o={})=>{const w=put(x,b,W-M,y,{s:22,w:750,a:'right',...K,...o});put(x,a,M,y,{s:22,w:600,max:W-2*M-w-10,...K,...o});y+=33},rule=()=>{x.fillStyle='#000';for(let i=M;i<W-M;i+=9)x.fillRect(i,y-14,5,2);y+=20};
 put(x,title,W/2,y,{s:46,w:900,a:'center',ls:-.04,...K});y+=38;put(x,sub,W/2,y,{s:24,w:700,a:'center',max:340,...K});y+=30;put(x,date,W/2,y,{s:19,w:500,a:'center',...K});y+=36;
 blocks.forEach(b=>{rule();b.forEach(r=>row(r[0],r[1]));y-=2});rule();y+=10;row(total[0],total[1],{s:31,w:900});y+=2;row(change[0],change[1]);y+=8;
 const r=rnd(seed);x.fillStyle='#000';for(let i=52;i<W-52;){const w=1+(r()*4|0);x.fillRect(i,y-12,w,62);i+=w+1+(r()*3|0)}y+=84;foot.forEach(t=>{put(x,t,W/2,y,{s:20,w:600,a:'center',max:340,...K});y+=28});
 const h=Math.min(c.height,y+12),a=x.getImageData(0,0,W,h).data,q=rnd(5),fade=Array.from({length:W},(_,i)=>i>250&&i<254?.55:q()<.02?.8:1),[o,k]=cv(W*3,h*3+18),e=k.createImageData(W*3,h*3);
 for(let j=0;j<h;j++){const band=.9+.1*Math.sin(j/23);for(let i=0;i<W;i++){const blk=a[(j*W+i)*4]<148,p=blk?255-(255-34)*fade[i]*band*(.9+q()*.1):250-q()*5;for(let u=0;u<3;u++)for(let v=0;v<3;v++){const z=((j*3+u)*W*3+i*3+v)*4,s=blk&&(u===2||v===2)?p+26:p;e.data[z]=e.data[z+1]=e.data[z+2]=s;e.data[z+3]=255}}}k.putImageData(e,0,0);
 k.fillStyle='#FAFAF8';k.beginPath();k.moveTo(0,h*3);for(let i=0;i<=W*3;i+=24){k.lineTo(i+12,h*3+17);k.lineTo(i+24,h*3)}k.fill();return o}
/* 은색 칸 긁기: 절반 넘게 긁으면 open()을 불러요 */
function scratch(c,open){const W=c.width=640,H=c.height=200,x=c.getContext('2d',{willReadFrequently:true}),g=x.createLinearGradient(0,0,W,H);['#A9A9A5','#D9D9D5','#8F8F8B','#C9C9C5','#9C9C98'].forEach((k,i)=>g.addColorStop(i/4,k));x.fillStyle=g;x.fillRect(0,0,W,H);
 x.save();x.rotate(-.3);for(let j=0;j<10;j++)for(let i=0;i<8;i++)put(x,'혼행',i*110-90+(j%2)*55,j*44,{s:23,w:900,c:'rgba(0,0,0,.12)'});x.restore();put(x,'긁어 보세요',W/2,H/2+13,{s:38,w:800,a:'center'});grain(x,W,H,24);
 const S=20,seen=new Set,need=W/S*(H/S)*.5;let on=false,p=null;const mv=e=>{if(!on)return;const r=c.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*W,Y=(e.clientY-r.top)/r.height*H,q=p||[X-1,Y];x.globalCompositeOperation='destination-out';x.lineWidth=66;x.lineCap='round';x.beginPath();x.moveTo(...q);x.lineTo(X,Y);x.stroke();const st=Math.ceil(Math.hypot(X-q[0],Y-q[1])/18)+1;for(let s=0;s<=st;s++){const a=q[0]+(X-q[0])*s/st,b=q[1]+(Y-q[1])*s/st;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const u=(a/S|0)+i,v=(b/S|0)+j;if(u>=0&&v>=0&&u<W/S&&v<H/S)seen.add(u+','+v)}}p=[X,Y];if(seen.size>need){on=false;open()}};
 c.onpointerdown=e=>{on=true;p=null;try{c.setPointerCapture(e.pointerId)}catch{}mv(e)};c.onpointermove=mv;c.onpointerup=c.onpointercancel=()=>{on=false;p=null}}
/* 여행 포스터: 다녀온 곳을 지도 자리대로 놓고 한 줄로 잇는다. 사진을 넣으면 사진 위에 그린다 */
function symbol(x,src,cx,cy,size,color){x.save();x.translate(cx-size*.5,cy-size*.5);x.scale(size/250,size/250);x.fillStyle=color;for(const m of src.matchAll(/<path([^>]*)\/>/g)){const d=/\sd="([^"]+)"/.exec(m[1]);if(d)x.fill(new Path2D(d[1]),/evenodd/.test(m[1])?'evenodd':'nonzero')}x.restore()}
function spread(stops,X,Y,W,H,gap){const xs=stops.map(s=>s.lng*.8),ys=stops.map(s=>-s.lat),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys),k=Math.min(W/((b-a)||1e-9),H/((d-c)||1e-9)),kx=Math.min(k*1.7,W/((b-a)||1e-9)),ky=Math.min(k*1.7,H/((d-c)||1e-9));
 const P=stops.map((s,i)=>[X+W/2+(b-a?(xs[i]-(a+b)/2)*kx:0),Y+H/2+(d-c?(ys[i]-(c+d)/2)*ky:0)]);
 for(let n=0;n<400;n++){let moved=false;for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){let u=P[i][0]-P[j][0],v=P[i][1]-P[j][1],l=Math.hypot(u,v);if(l<1){u=Math.cos(i*2.4);v=Math.sin(i*2.4);l=1}if(l<gap){const m=(gap-l)/2/l*.6;P[i][0]+=u*m;P[i][1]+=v*m;P[j][0]-=u*m;P[j][1]-=v*m;moved=true}}
  for(const p of P){p[0]=Math.min(X+W,Math.max(X,p[0]));p[1]=Math.min(Y+H,Math.max(Y,p[1]))}if(!moved)break}return P}
async function tripPoster({city,stops},{head,foot},{h:H=1920,pal=['#bdfe94','#a24c29'],pic=null}={}){
 await Promise.all([logoImg.decode().catch(()=>0),fontsFor([head,city,foot,...stops.map(s=>s.name)].join(''))]);
 const W=1080,M=76,[c,x]=cv(W,H),story=H>1600,[fg,bg]=pal,top=story?250:92,bot=H-(story?260:84),light=!pic&&bg==='#b2d9b9',ink=light?'#161616':'#fff';
 x.fillStyle=bg;x.fillRect(0,0,W,H);
 if(pic){cover(x,pic,0,0,W,H,.45);const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(0,0,0,.62)');g.addColorStop(.36,'rgba(0,0,0,.18)');g.addColorStop(.6,'rgba(0,0,0,.2)');g.addColorStop(1,'rgba(0,0,0,.74)');x.fillStyle=g;x.fillRect(0,0,W,H)}
 else{x.fillStyle=fg;x.beginPath();x.ellipse(W-80,story?90:0,300,250,.35,0,7);x.fill();x.beginPath();x.ellipse(W-310,story?-20:-120,210,190,-.2,0,7);x.fill();if(story){x.beginPath();x.ellipse(170,H+10,330,150,-.12,0,7);x.fill();x.beginPath();x.ellipse(430,H+40,220,110,.1,0,7);x.fill()}}
 put(x,city,M-6,top+(story?172:150),{s:story?208:180,w:800,c:ink,ls:.01,max:560});put(x,head,M,top+(story?282:244),{s:story?68:60,w:800,c:ink,ls:-.03,max:W-2*M});
 /* 아래 글 */
 let y=bot;brand(x,W-M,y,58,ink,true);put(x,foot,M,y,{s:42,w:700,c:ink,max:740});y-=96;
 /* 다녀온 길 */
 const n=stops.length,R=n===1?(story?300:210):n<=4?(story?104:84):n<=7?(story?84:66):(story?62:48),name=n<=7,Y0=top+(story?350:300)+R,Y1=y-R-(name?58:16);
 if(n){const P=n===1?[[W/2,(Y0+Y1)/2]]:spread(stops,M+R+(name?50:0),Y0,W-2*(M+R+(name?50:0)),Math.max(10,Y1-Y0),R*2+(name?88:36));
  if(n>1){x.strokeStyle=fg;x.lineWidth=R*.24;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(...P[0]);for(let i=0;i<n-1;i++){const a=P[i-1]||P[i],b=P[i],d=P[i+1],e=P[i+2]||d;x.bezierCurveTo(b[0]+(d[0]-a[0])/6,b[1]+(d[1]-a[1])/6,d[0]-(e[0]-b[0])/6,d[1]-(e[1]-b[1])/6,d[0],d[1])}x.stroke()}
  P.forEach((p,i)=>{x.fillStyle=fg;x.beginPath();x.arc(p[0],p[1],R,0,7);x.fill();symbol(x,stops[i].sym,p[0],p[1],R*(n===1?1.55:1.85),pic?'#161616':bg)});
  if(name)P.forEach((p,i)=>{const s=n===1?48:n<=4?34:28,t=stops[i].name.length>13?stops[i].name.slice(0,12)+'…':stops[i].name;x.save();x.font=`800 ${s}px ${FF}`;x.letterSpacing=(-.03*s)+'px';const w=x.measureText(t).width/2,q=Math.min(W-34-w,Math.max(34+w,p[0]));x.textAlign='center';x.lineJoin='round';x.lineWidth=13;x.strokeStyle=bg;if(pic){x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=16}else x.strokeText(t,q,p[1]+R+s*1.3);x.fillStyle=ink;x.fillText(t,q,p[1]+R+s*1.3);x.restore()})}
 return c}
/* 공유 이미지의 다른 형태들: 네 컷, 글자, 목록, 우표. 사진은 내 사진이 먼저고, 없으면 그림이나 도시 사진을 쓴다 */
const loadImg=u=>new Promise(r=>{const m=new Image;m.onload=()=>r(m);m.onerror=()=>r(null);m.src=u});
const credit=(x,W,H,c)=>put(x,'사진 한국관광공사',W-28,H-26,{s:22,w:500,c,a:'right'});
async function photosFor(d,pics,n){if(pics.length)return{list:pics.slice(0,n),own:true};return{list:(await Promise.all(d.city_photos.slice(0,n).map(loadImg))).filter(Boolean),own:false}}
const readyFor=(d,c)=>Promise.all([logoImg.decode().catch(()=>0),fontsFor([d.city,c.full,c.head,c.foot,d.day,d.value,'사진 한국관광공사',...d.stops.map(s=>s.name+(s.chip||s.cat))].join(''))]);
function fit(x,t,w,s,n){let l=lines(x,t,w,s,800,-.03);while(l.length>n&&s>36){s*=.9;l=lines(x,t,w,s,800,-.03)}return{l:l.slice(0,n),s}}
async function cuts(d,c,{h:H,pal=0,pals,pics=[]}){await readyFor(d,c);const W=1080,[k,x]=cv(W,H),story=H>1600;x.fillStyle='#161616';x.fillRect(0,0,W,H);
 const X=story?150:110,Y=story?130:75,w=W-X*2,hh=H-Y*2,p=36,g=20,foot=story?210:180;x.fillStyle='#fff';x.fillRect(X,Y,w,hh);
 const cols=story?1:2,rows=story?4:2,cw=(w-p*2-g*(cols-1))/cols,ch=(hh-p-foot-g*(rows-1))/rows,ph=await photosFor(d,pics,4);let used=false,extra=0;
 for(let i=0;i<4;i++){const cx=X+p+(i%cols)*(cw+g),cy=Y+p+(i/cols|0)*(ch+g),s=d.stops[i];x.save();x.beginPath();x.rect(cx,cy,cw,ch);x.clip();
  if(ph.own&&ph.list[i])cover(x,ph.list[i],cx,cy,cw,ch);
  else if(s){const[f,b]=pals[(pal+i)%pals.length],ink=b==='#b2d9b9'?'#161616':'#fff';x.fillStyle=b;x.fillRect(cx,cy,cw,ch);x.fillStyle=f;x.beginPath();x.ellipse(cx+cw*.92,cy+ch*.02,cw*.3,ch*.42,.3,0,7);x.fill();x.beginPath();x.arc(cx+cw/2,cy+ch*.47,ch*.33,0,7);x.fill();symbol(x,s.sym,cx+cw/2,cy+ch*.47,ch*.58,b);put(x,s.name,cx+24,cy+ch-24,{s:30,w:800,c:ink,max:cw-48})}
  else if(!ph.own&&ph.list.length){cover(x,ph.list[extra++%ph.list.length],cx,cy,cw,ch);used=true}
  else{const[f,b]=pals[(pal+i)%pals.length];x.fillStyle=b;x.fillRect(cx,cy,cw,ch);x.fillStyle=f;x.beginPath();x.arc(cx+cw/2,cy+ch/2,ch*.33,0,7);x.fill()}
  x.restore()}
 const by=Y+hh-foot/2,q=fit(x,c.full,w-p*2-210,62,2);q.l.forEach((t,i)=>put(x,t,X+p,by+(q.l.length>1?-42:4)+i*q.s*1.14,{s:q.s,w:800,ls:-.03}));put(x,c.foot,X+p,by+(q.l.length>1?76:58),{s:q.l.length>1?28:32,w:600,c:'#555',max:w-p*2-200});brand(x,X+w-p,by+30,62,'#161616',true);if(used)credit(x,W,H,'rgba(255,255,255,.7)');return k}
async function letters(d,c,{h:H,pics=[]}){await readyFor(d,c);const W=1080,[k,x]=cv(W,H),story=H>1600,ph=await photosFor(d,pics,1);x.fillStyle='#fff';x.fillRect(0,0,W,H);
 const[t,y]=cv(W,H),s=story?720:480,ch=[...d.city].slice(0,2),top=story?230:110;y.font=`900 ${s}px ${FF}`;y.textAlign='center';y.textBaseline='alphabetic';y.fillStyle='#161616';
 ch.forEach((q,i)=>story?y.fillText(q,W/2,top+s*.86+i*s*.95):y.fillText(q,W/2+(ch.length>1?(i-.5)*s*.98:0),top+s*1.12));
 if(ph.list[0]){y.globalCompositeOperation='source-in';const a=story?top:top+s*.2,b=story?s*2:s*1.1;cover(y,ph.list[0],0,a,W,b)}
 x.drawImage(t,0,0);const M=90,b=H-(story?170:110),q=fit(x,c.head,W-M*2-220,story?62:56,2);put(x,c.foot,M,b,{s:34,w:600,c:'#6b6b6b',max:W-M*2-220});q.l.forEach((l,i)=>put(x,l,M,b-58-(q.l.length-1-i)*q.s*1.18,{s:q.s,w:800,ls:-.03}));brand(x,W-M,b,64,'#161616',true);if(!ph.own&&ph.list[0])credit(x,W,H,'#767676');return k}
async function listing(d,c,{h:H,pics=[],pal=0,pals}){await readyFor(d,c);const W=1080,M=90,[k,x]=cv(W,H),story=H>1600,ph=await photosFor(d,pics,1);x.fillStyle=pals[pal][1];x.fillRect(0,0,W,H);if(ph.list[0])cover(x,ph.list[0],0,0,W,H);
 const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(0,0,0,.1)');g.addColorStop(.3,'rgba(0,0,0,.12)');g.addColorStop(.62,'rgba(0,0,0,.66)');g.addColorStop(1,'rgba(0,0,0,.86)');x.fillStyle=g;x.fillRect(0,0,W,H);
 let y=H-(story?170:100);brand(x,W-M,y,62,'#fff',true);put(x,d.day,M,y,{s:34,w:600,c:'#fff',max:600});y-=104;const L=d.stops.slice(0,story?5:4);
 for(let i=L.length-1;i>=0;i--){const r=L[i],w=put(x,r.chip||r.cat,W-M,y,{s:36,w:500,c:'rgba(255,255,255,.88)',a:'right'});put(x,r.name,M,y,{s:40,w:800,c:'#fff',max:W-M*2-w-40});y-=62;x.fillStyle='rgba(255,255,255,.38)';x.fillRect(M,y,W-M*2,2);y-=36}
 const q=fit(x,c.full,W-M*2,story?108:92,2);y-=6;q.l.forEach((t,i)=>put(x,t,M,y-(q.l.length-1-i)*q.s*1.16,{s:q.s,w:800,c:'#fff',ls:-.03}));if(!ph.own&&ph.list[0])credit(x,W,H,'rgba(255,255,255,.7)');return k}
async function stamp(d,c,{h:H,pics=[],pal=0,pals}){await readyFor(d,c);const W=1080,[k,x]=cv(W,H),story=H>1600,ph=await photosFor(d,pics,1),bg='#DEDEDB',X=story?140:210,w=W-X*2,Y=story?270:80,h=story?1120:930,p=story?60:52;x.fillStyle=bg;x.fillRect(0,0,W,H);x.fillStyle='#fff';x.fillRect(X,Y,w,h);x.fillStyle=bg;
 const nx=Math.round(w/50),ny=Math.round(h/50);for(let i=0;i<=nx;i++)for(const e of[Y,Y+h]){x.beginPath();x.arc(X+i*w/nx,e,15,0,7);x.fill()}for(let i=0;i<=ny;i++)for(const e of[X,X+w]){x.beginPath();x.arc(e,Y+i*h/ny,15,0,7);x.fill()}
 const ix=X+p,iy=Y+p,iw=w-p*2,ih=h-p*2;x.save();x.beginPath();x.rect(ix,iy,iw,ih);x.clip();x.fillStyle=pals[pal][1];x.fillRect(ix,iy,iw,ih);if(ph.list[0]){cover(x,ph.list[0],ix,iy,iw,ih);const g=x.createLinearGradient(0,iy,0,iy+ih);g.addColorStop(0,'rgba(0,0,0,.5)');g.addColorStop(.32,'rgba(0,0,0,0)');g.addColorStop(.68,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=g;x.fillRect(ix,iy,iw,ih)}x.restore();
 put(x,d.city,ix+36,iy+(story?172:150),{s:story?150:128,w:800,c:'#fff',ls:.01,max:iw-72});put(x,d.value,ix+38,iy+ih-42,{s:story?88:76,w:800,c:'#fff',max:iw*.55});
 const r=story?155:128,cx=X+w-(story?45:20),cy=Y+h-(story?-10:10);x.save();x.translate(cx,cy);x.rotate(-.24);x.strokeStyle='#161616';x.lineWidth=6;x.beginPath();x.arc(0,0,r,0,7);x.stroke();x.lineWidth=4;x.beginPath();x.arc(0,0,r*.73,0,7);x.stroke();put(x,d.md,0,-2,{s:r*.3,w:800,a:'center',max:r*1.3});put(x,d.wd,0,r*.27,{s:r*.22,w:800,a:'center'});x.restore();
 const b=H-(story?175:95),q=fit(x,c.head,W-X-90-250,story?58:50,2);put(x,c.foot,X,b,{s:32,w:600,c:'#555',max:w-200});q.l.forEach((l,i)=>put(x,l,X,b-54-(q.l.length-1-i)*q.s*1.16,{s:q.s,w:800,ls:-.03}));brand(x,X+w,b,62,'#161616',true);if(!ph.own&&ph.list[0])credit(x,W,H,'#767676');return k}
const FORMS={cuts,letters,listing,stamp};
const pickMany=(n,cb)=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.multiple=n>1;i.onchange=async()=>{const out=[];for(const f of[...i.files].slice(0,n)){const u=URL.createObjectURL(f),m=await loadImg(u);if(m){const k=Math.min(1,1920/Math.max(m.width,m.height)),[c,x]=cv(m.width*k|0,m.height*k|0);x.drawImage(m,0,0,c.width,c.height);out.push(c)}URL.revokeObjectURL(u)}cb(out)};i.click()};
return{QZ,GR,gradeOf,licCard,receipt,tripPoster,FORMS,pickMany,scratch,save,share,poster,pick,esc,two,calm}})();
