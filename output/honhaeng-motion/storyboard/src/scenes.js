// 시간값 t(초) 하나로 모든 요소의 위치가 정해진다. draw(t)만 부르면 그 순간의 화면이 나온다.
const W=1920,H=1080,DUR=60;
const LIME='#BCFD93',BRICK='#A14B29',INK='#15170F',COAL='#25261F',WHITE='#F6F5F0',MUTE='#A9AA9F';
const cv=document.getElementById('c');cv.width=W;cv.height=H;
let g=cv.getContext('2d');
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,p)=>a+(b-a)*p;
const prog=(t,s,d)=>clamp((t-s)/d);
const outC=p=>1-Math.pow(1-p,3),inC=p=>p*p*p,ioC=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2,outX=p=>p>=1?1:1-Math.pow(2,-10*p);
const spring=(t,s,k=9,w=11)=>{const x=t-s;return x<=0?0:1-Math.exp(-k*x)*Math.cos(w*x)};
const bounce=p=>{const n=7.5625,d=2.75;if(p<1/d)return n*p*p;if(p<2/d)return n*(p-=1.5/d)*p+.75;if(p<2.5/d)return n*(p-=2.25/d)*p+.9375;return n*(p-=2.625/d)*p+.984375};
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const IMG={},STAMP={};

const ICON={
 meal:['M32 117 217 113 211 145 198 170 178 188 70 190 48 173 38 148ZM51 132 57 151 72 170 82 175 168 174 184 164 195 144 197 129Z','M79 188 177 187 183 198 74 199Z','M131 40 190 111 180 119 121 48Z','M152 31 207 104 197 111 142 39Z','M76 58 83 48 90 58 86 69 78 79 79 91 68 94 66 78 72 67Z','M101 48 108 41 115 50 111 60 104 69 105 81 94 83 93 67 99 57Z'],
 walk:['M132 20 150 24 160 36 158 51 146 61 130 57 121 43 124 29Z','M121 61 145 63 160 79 166 101 185 112 180 126 153 119 143 101 136 132 154 151 173 190 155 200 135 169 116 155 102 185 78 216 61 205 82 171 96 128 104 91 91 103 85 128 70 124 75 94 96 71Z','M149 193 170 184 184 192 190 202 171 211 157 207Z','M60 201 79 211 76 222 60 230 46 221Z'],
 pine:['M122 214 119 168 136 167 139 215Z','M60 172 92 128 78 127 108 86 96 84 129 28 160 82 149 85 181 126 166 128 199 170 131 176Z'],
 lamp:['M118 232 122 62 134 61 138 231Z','M98 231 158 229 162 241 95 242Z','M88 66 100 34 156 31 170 63Z','M97 70 161 68 150 96 109 98Z'],
 cup:['M48 92 178 88 170 160 150 184 76 186 56 162Z','M172 104 206 103 210 132 190 152 170 150 174 137 186 136 195 126 192 116 172 118Z','M40 198 188 194 184 207 46 209Z','M92 72 86 58 97 44 106 50 98 60 104 71Z','M124 70 118 56 129 41 138 47 130 58 136 69Z']
};
const LOGO=['M7.0,5.8 L8.1,4.9 L10.4,5.2 L13.3,4.6 L16.1,4.7 L19.2,4.3 L20.4,5.3 L19.6,8.0 L16.6,8.4 L14.0,8.2 L10.8,8.9 L8.0,8.5Z','M12.3,9.8 L15.4,9.6 L18.6,10.6 L20.6,12.8 L21.6,15.9 L20.9,19.3 L19.3,21.6 L16.2,23.6 L13.2,23.8 L9.8,22.7 L7.6,20.5 L6.4,17.5 L7.0,14.2 L8.8,11.7Z M13.1,13.7 L11.5,14.3 L10.6,15.7 L10.4,17.3 L11.1,18.8 L12.4,19.8 L14.3,20.0 L15.9,19.4 L17.0,18.2 L17.2,16.5 L16.5,15.0 L15.1,13.9Z'].map(d=>new Path2D(d));

function cover(c,im,x,y,w,h,z=1,ox=0,oy=0){const s=Math.max(w/im.width,h/im.height)*z,iw=im.width*s,ih=im.height*s;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(im,x+(w-iw)*(.5+ox),y+(h-ih)*(.5+oy),iw,ih);c.restore()}
function stamp(name,fill){const key=name+fill;if(STAMP[key])return STAMP[key];
  const c=mk(1024,1024),x=c.getContext('2d');x.save();x.scale(4,4);x.fillStyle=IMG[fill]?'#000':fill;ICON[name].forEach(d=>x.fill(new Path2D(d),'evenodd'));x.restore();
  if(IMG[fill]){x.globalCompositeOperation='source-in';cover(x,IMG[fill],0,0,1024,1024,1.15,.35,.1)}
  return STAMP[key]=c}
function icon(name,x,y,s,fill,{rot=0,flip=1,a=1}={}){if(a<=0||s<=0)return;g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(rot);g.scale(flip,1);g.drawImage(stamp(name,fill),-s/2,-s/2,s,s);g.restore()}
function T(s,x,y,size,color=WHITE,{w=700,al='left',a=1,ls=-.03}={}){if(a<=0)return;g.save();g.globalAlpha*=clamp(a);g.font=`${w} ${size}px PV`;g.letterSpacing=(ls*size)+'px';g.textAlign=al;g.textBaseline='alphabetic';g.fillStyle=color;g.fillText(s,x,y);g.restore()}
// 등장은 스프링, 퇴장은 이즈 인
function L(s,x,y,size,color,t,at,o={}){const p=spring(t,at,9,8),q=o.out?inC(prog(t,o.out,.3)):0;if(p<=0||q>=1)return;
  T(s,x,y+(1-p)*size*.7-q*size*.5,size,color,{...o,a:clamp((t-at)/.16)*(1-q)*(o.a??1)})}
function R(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function poly(p,c){g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()}
function pill(s,x,y,c,bg,al='right'){g.save();g.font='600 26px PV';const w=g.measureText(s).width+40;const x0=al=='right'?x-w:x;g.restore();R(x0,y,w,48,24,bg);T(s,x0+w/2,y+33,26,c,{w:600,al:'center',ls:-.01})}
function logo(cx,cy,s,c,a=1){g.save();g.globalAlpha*=a;g.translate(cx-14*s,cy-14.2*s);g.scale(s,s);g.fillStyle=c;LOGO.forEach(p=>g.fill(p,'evenodd'));g.restore()}
function lobe(cx,cy,rx,ry,t,seed){g.beginPath();const n=200;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,k=1+.05*Math.sin(2*a+t*.7+seed)+.035*Math.sin(3*a-t*.5+seed*2);const x=cx+Math.cos(a)*rx*k,y=cy+Math.sin(a)*ry*k;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.fill()}
function blob(cx,cy,r,t,c=LIME){g.fillStyle=c;lobe(cx,cy,r,r*.52,t,1);lobe(cx-r*.78,cy+r*.42,r*.46,r*.38,t*1.2,3);lobe(cx+r*.66,cy-r*.1,r*.56,r*.42,t*.9,5)}
function dust(t,c,a,n=9){for(let i=0;i<n;i++){const sp=.4+rnd(i+3)*1.3,x=rnd(i)*W+Math.sin(t*.22*sp+i)*60,y=rnd(i+20)*H+Math.cos(t*.18*sp+i*2)*45,s=12+rnd(i+9)*26;g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(t*.12*sp+i);poly([[-s,-s*.5],[s*.7,-s*.7],[s,s*.4],[-s*.5,s*.6]],c);g.restore()}}

// 문: 살짝 어긋나게 오린 모양. o=열린 정도
function door(x,y,s,o,inside,leaf,frame){g.save();g.translate(x,y);g.scale(s,s);
  poly([[-172,-372],[176,-380],[184,330],[-180,334]],frame);
  g.save();g.beginPath();[[-138,-338],[142,-344],[148,326],[-144,328]].forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.clip();
  if(IMG[inside])cover(g,IMG[inside],-150,-350,310,690,1.1,.1,.2);else{g.fillStyle=inside;g.fillRect(-150,-350,310,690)}g.restore();
  const e=lerp(142,-92,o),d=lerp(0,38,o);
  poly([[-138,-338],[e,-344-d],[e+6*(1-o),326+d],[-144,328]],leaf);
  if(o<.95){g.fillStyle=frame;const k=lerp(98,-112,o);poly([[k,-16],[k+18*(1-o*.6),-18],[k+20*(1-o*.6),32],[k+2,34]],frame)}
  g.restore()}

const KR=[[126.55,37.75],[127,38.05],[127.4,38.3],[128.36,38.61],[128.62,38.2],[129.02,37.65],[129.36,37.2],[129.45,36.7],[129.38,36.1],[129.57,36.05],[129.5,35.65],[129.2,35.2],[128.9,35.05],[128.6,34.85],[128.3,34.88],[128,34.92],[127.75,34.78],[127.6,34.6],[127.3,34.5],[126.9,34.35],[126.5,34.3],[126.15,34.6],[126.38,35],[126.35,35.5],[126.62,35.85],[126.5,36.3],[126.3,36.6],[126.15,36.8],[126.6,37],[126.78,37.2],[126.6,37.5]],JJ=[[126.16,33.3],[126.35,33.47],[126.75,33.55],[126.94,33.45],[126.8,33.3],[126.4,33.22]];
const HAD=[127.75,35.07];
const mp=([a,b],cx)=>[cx+(a-127.8)*144,535-(b-35.95)*174];
const inside=(p,P)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[a,b]=P[i],[c,d]=P[j];if((b>p[1])!=(d>p[1])&&p[0]<(c-a)*(p[1]-b)/(d-b)+a)r=!r}return r};
const DOT=[HAD];for(let i=0,k=0;DOT.length<92&&k<9e3;k++){const p=[126.1+rnd(k*2+1)*3.5,34.3+rnd(k*2+2)*4.3];if(!inside(p,KR))continue;if(DOT.every(q=>Math.hypot((q[0]-p[0])*144,(q[1]-p[1])*174)>21))DOT.push(p)}
function map(cx,land,f){poly(KR.map(p=>mp(p,cx)),land);poly(JJ.map(p=>mp(p,cx)),land);DOT.forEach((p,i)=>{const[x,y]=mp(p,cx),[r,c,a,gl]=f(i,p);if(r<=0)return;g.save();g.globalAlpha*=a;if(gl){const q=g.createRadialGradient(x,y,1,x,y,r*4.5);q.addColorStop(0,gl);q.addColorStop(1,gl.replace(/[\d.]+\)$/,'0)'));g.fillStyle=q;g.beginPath();g.arc(x,y,r*4.5,0,7);g.fill()}g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore()})}
// 8 로고
function s8(t){g.fillStyle=LIME;g.fillRect(0,0,W,H);dust(t+2,'#AEEF85',1-prog(t,3.1,.45));
  const cx=590,cy=520,s=23,N=7;
  for(let i=0;i<N+1;i++){const p=spring(t,.1+i*.09,7,7),q=1-p,an=rnd(i+2)*6.28,far=700;if(t<.1+i*.09)continue;
    g.save();g.translate(cx+Math.cos(an)*far*q,cy+Math.sin(an)*far*q);g.rotate(q*(rnd(i)-.5)*4);g.scale(s,s);g.translate(-14,-14.2);g.fillStyle=INK;
    if(i==N)g.fill(LOGO[0]);else{const a=i/N*Math.PI*2,b=(i+1.015)/N*Math.PI*2;g.beginPath();g.moveTo(14,16.8);g.arc(14,16.8,14,a,b);g.closePath();g.clip();g.fill(LOGO[1],'evenodd')}g.restore()}
  L('혼행',890,530,270,INK,t,.95,{w:800,ls:-.05});L('혼자여도 괜찮은 곳, 미리 알고 가요',902,650,58,INK,t,1.45,{w:700})}

const PAPER='#F6F4EC',STONE='#E3E1D7',PALE='#E4FACF',PEACH='#FBE6D8',DIM='#6C6D62';
const mix=(a,b,p)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=h(a),B=h(b);return`rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],clamp(p)))).join()})`};
const bg=c=>{g.fillStyle=c;g.fillRect(0,0,W,H)};
function panel(x,y,w,h,r,c='#fff',sh=.12){g.save();g.shadowColor=`rgba(60,50,30,${sh})`;g.shadowBlur=50;g.shadowOffsetY=18;R(x,y,w,h,r,c);g.restore()}
// 9 시연: 와이어프레임에 있는 구성 요소만 크게 움직인다
const PL=[{n:'재첩국집',k:'하동, 음식점',ph:'red',ox:-.1,ic:'meal',l:'혼자 앉는 자리가 있어요',tm:'12:00',dur:'12:00~13:00, 1시간'},
 {n:'솔숲 산책길',k:'하동, 산책',ph:'green',ox:.1,ic:'pine',l:'오전에는 한산해요',tm:'10:00',dur:'10:00~11:00, 1시간'},
 {n:'강가 카페',k:'하동, 카페',ph:'wall',ox:0,ic:'cup',l:'창가에 1인석이 있어요',tm:'10:00',dur:'10:00~11:00, 1시간'},
 {n:'저녁 산책길',k:'하동, 산책',ph:'blue',ox:0,ic:'lamp',l:'가로등 있는 큰길이에요',tm:'19:00',dur:'19:00~19:30, 30분'}];
function hl(s,x,y,sz,p){g.save();g.font=`600 ${sz}px PV`;g.letterSpacing=(-.02*sz)+'px';const w=g.measureText(s).width;g.restore();if(p>0)R(x-sz*.35,y-sz*1.05,(w+sz*.7)*clamp(p),sz*1.5,sz*.45,LIME);T(s,x,y,sz,p>.5?INK:DIM,{w:600,ls:-.02})}
function heart(x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=c;g.beginPath();g.moveTo(0,9);g.bezierCurveTo(-16,-3,-9,-14,0,-6);g.bezierCurveTo(9,-14,16,-3,0,9);g.fill();g.restore()}
// 장소 카드: 사진 4:3, 글은 사진 아래, 왼쪽 위 하트
function pcard(cx,cy,w,d,{h=0,hp=0,a=1,rot=0}={}){if(a<=0||w<=0)return;g.save();g.globalAlpha*=clamp(a);g.translate(cx,cy);g.rotate(rot);const k=w/440;g.scale(k,k);g.translate(-220,-255);
  panel(0,0,440,510,36);g.save();g.beginPath();g.roundRect(20,20,400,300,24);g.clip();cover(g,IMG[d.ph+'C'],20,20,400,300,1.1,d.ox,0);g.restore();icon(d.ic,220,175,200,LIME);
  g.fillStyle='#fff';g.beginPath();g.arc(62,62,26,0,7);g.fill();if(hp>0)heart(62,63,1.35*hp,INK);else{g.globalAlpha*=.35;heart(62,63,1.1,'#8A8A87')}g.globalAlpha=clamp(a);
  T(d.k,24,364,22,'#767676',{w:500,ls:-.01});T(d.n,23,408,36,INK,{w:700});hl(d.l,32,462,27,h);g.restore()}
// 일정 칸: 왼쪽 굵은 선, 아래 손잡이
function block(x,y,w,h,d,{a=1,hp=0,s=1,line=1}={}){if(a<=0)return;g.save();g.globalAlpha*=clamp(a);g.translate(x+w/2,y+h/2);g.scale(s,s);g.translate(-w/2,-h/2);panel(0,0,w,h,22,'#fff',.13);
  g.save();g.beginPath();g.roundRect(0,0,w,h,22);g.clip();g.fillStyle=INK;g.fillRect(0,0,10,h);g.restore();R(w/2-34,h-15,68,7,4,'#CFCFCC');
  T(d.n,38,52,36,INK,{w:700});T(d.dur,38,88,23,'#767676',{w:500,ls:-.01});if(line)hl(d.l,w-350,68,27,hp);g.restore()}
function hand(x,y,pr=0,a=1){if(a<=0)return;g.save();g.globalAlpha*=clamp(a);g.fillStyle='rgba(21,23,15,.16)';g.beginPath();g.arc(x,y,34+pr*12,0,7);g.fill();g.fillStyle=INK;g.beginPath();g.arc(x,y,13,0,7);g.fill();g.restore()}
const PIN=[[1030,560],[1330,400],[1650,600]];
const QA=[{s:1.5,e:5.5,q:'다들 쳐다보나?',a:['혼자 앉는','자리가 있어요'],b:'먼저 보고, 마음에 들면 담아요',at:.95,bt:2.2},
 {s:5.5,e:9.5,q:'이제 어디 가지?',a:['오전엔','한산해요'],b:'붐비면 가까운 곳으로 바꿔요',at:1.2,bt:2.35},
 {s:9.5,e:14.6,q:'뒤에 누구 있나?',a:['밤에는','이 길이 밝아요'],b:'가로등 있는 큰길로 걸어요',at:1.0,bt:1.8}];
const disc=(x,y,r,c)=>{if(r<=0)return;g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const glow=(x,y,r,a,c='255,236,160')=>{if(a<=0)return;const q=g.createRadialGradient(x,y,4,x,y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)};
// ===== 한 동네. 가로 5200. l=0이면 색이 빠지고 1이면 돌아온다 =====
const GY=880,OFFC='#8E9083';
function win(x,y,w,h,l){R(x,y,w,h,8,mix('#8D8F84','#FFE9A6',l));g.fillStyle=mix('#7C7E74','#C98B3C',l);g.fillRect(x+w/2-3,y,6,h);g.fillRect(x,y+h/2-3,w,6)}
function house(x,w,h,l,roof='#A14B29',wall='#F3E6CE'){poly([[x,GY-h],[x+w,GY-h+4],[x+w-4,GY],[x+4,GY]],mix('#C3C2B7',wall,l));poly([[x-34,GY-h+6],[x+w*.48,GY-h-120],[x+w+34,GY-h+8]],mix('#9C9D91',roof,l))}
function shop(x,name,ic,l,sh,o={}){const w=620,h=400;poly([[x,GY-h],[x+w,GY-h-6],[x+w-3,GY],[x+3,GY]],mix('#C9C8BD','#F6E9D3',l));
  R(x+26,GY-h+22,w-52,78,14,mix('#A7A89C','#A14B29',l));icon(ic,x+80,GY-h+61,76,mix('#DEDDD3','#FFF3E2',l));T(name,x+128,GY-h+79,46,mix('#E3E2D8','#FFF3E2',l),{w:800});
  // 문과 창
  R(x+40,GY-250,170,250,8,mix('#8B8D81','#FFE3A0',l));R(x+236,GY-250,350,196,8,mix('#8B8D81','#FFE3A0',l));
  if(sh>.5){g.save();g.beginPath();g.rect(x+236,GY-250,350,196);g.clip();poly([[x+236,GY-104],[x+586,GY-104],[x+586,GY-86],[x+236,GY-86]],mix('#6F7166','#7F3717',l));
    if(o.pairs)[0,1,2].forEach(i=>[-1,1].forEach(k=>icon('meal',x+292+i*120+k*25,GY-134,58,'#5F6156')));
    if(o.solo){icon('meal',x+410,GY-140,84,'#A14B29');disc(x+410,GY-74,24,'#A14B29')}g.restore()}
  if(sh<1){const H=250*(1-sh);for(const[a,b]of[[x+40,170],[x+236,350]]){R(a,GY-250,b,H,6,mix('#A9AA9F','#C9B79C',l));g.fillStyle='rgba(60,62,52,.22)';for(let y=GY-250+16;y<GY-250+H;y+=18)g.fillRect(a,y,b,4)}}
  // 차양
  const n=10;for(let i=0;i<n;i++)poly([[x-14+i*(w+28)/n,GY-h+112],[x-14+(i+1)*(w+28)/n,GY-h+112],[x-26+(i+1)*(w+52)/n,GY-h+172],[x-26+i*(w+52)/n,GY-h+172]],i%2?mix('#D9D8CE','#FFF7EA',l):mix('#A7A89C','#E2572B',l))}
function lamps(xs,l){xs.forEach((x,i)=>{const k=Array.isArray(l)?l[i]:l;if(k>0){glow(x+4,GY-370,330,.85*k);g.save();g.globalAlpha=.4*k;poly([[x-60,GY-360],[x+70,GY-360],[x+210,GY+30],[x-200,GY+30]],'#FFF1B8');g.restore()}icon('lamp',x,GY-210,500,mix('#85877B','#3C3F33',k))})}
function busStop(x,l){R(x,GY-330,14,330,4,mix('#7C7E73','#3A3D31',l));disc(x+7,GY-350,56,mix('#A3A498','#A14B29',l));T('버스',x+7,GY-338,34,'#FFF7EA',{w:800,al:'center'});R(x+70,GY-90,230,20,8,mix('#8B8D81','#8A5A33',l));R(x+90,GY-70,14,70,3,mix('#8B8D81','#8A5A33',l));R(x+266,GY-70,14,70,3,mix('#8B8D81','#8A5A33',l))}
function bus(x,l=1,s=1,flip=1){g.save();g.translate(x,GY+34);g.scale(s*flip,s);R(-330,-300,660,250,44,mix('#A9AA9F','#5F9E3E',l));R(-330,-150,660,26,0,mix('#C9C8BD','#EAF7DD',l));for(let i=0;i<5;i++)R(-296+i*116,-262,98,90,14,mix('#D9D8CE','#FFF2C4',l));R(284,-262,40,130,10,mix('#D9D8CE','#FFF2C4',l));for(const k of[-190,190]){disc(k,-48,50,'#33362B');disc(k,-48,20,'#C9C8BD')}R(300,-96,34,26,10,'#FFE9A6');g.restore()}
function school(l){house(200,980,0,0);poly([[180,470],[1180,462],[1176,GY],[184,GY]],mix('#C9C8BD','#F6E6C6',l));poly([[150,476],[1210,466],[1190,424],[170,432]],mix('#9C9D91','#A14B29',l));poly([[580,300],[790,296],[790,470],[580,470]],mix('#C2C1B6','#F1DDB6',l));poly([[556,304],[684,214],[816,300]],mix('#9C9D91','#A14B29',l));disc(685,372,46,mix('#E3E2D8','#FFFFFF',l));g.strokeStyle='#5F6156';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(685,342);g.lineTo(685,372);g.lineTo(706,384);g.stroke()}
// st: 전체색, 학교 창 배열, 가게 등
function town(cx,z,st,f){const l=st.l??0;bg(mix('#E3E1D7',st.sky??'#FFF3DC',l));
  g.save();g.translate(960,GY+20);g.scale(z,z);g.translate(-cx,-GY-20);
  const hc=mix('#D2D1C6','#CDE8B4',l);[[300,900],[1700,1200],[3300,1100],[4700,1000]].forEach(([x,r],i)=>{g.fillStyle=hc;lobe(x,GY+60,r,470+i%2*90,0,i)});
  poly([[-3000,GY-6],[8000,GY],[8000,3000],[-3000,3000]],mix('#BDBCB1','#E9D3AE',l));poly([[-3000,GY+44],[8000,GY+48],[8000,GY+150],[-3000,GY+150]],mix('#A5A69A','#C8B08A',l));
  school(l);for(let r=0;r<2;r++)for(let i=0;i<8;i++){if(i==3||i==4)continue;const k=r*8+i;win(230+i*118,540+r*150,82,96,st.sch?st.sch(k):st.school??0)}
  R(640,680,90,200,8,mix('#7F8176','#A14B29',l));
  shop(1360,st.nameA??'옛날 빵집','cup',st.a??l,st.aSh??0);shop(2080,'골목 국밥','meal',st.b??l,1,st);
  house(2830,330,300,st.h??l,'#5F9E3E','#FBF0DC');win(2880,650,90,100,st.h??0);win(3020,650,90,100,st.h??0);T('숙소',2995,840,54,mix('#8E9083','#5F3A1D',st.h??l),{w:800,al:'center'});
  house(3230,300,240,l,'#A14B29','#F6E6C6');win(3330,720,100,96,st.h??0);
  lamps([3650,3930,4210],st.lamp??0);busStop(4460,l);f&&f();g.restore()}
const man=(x,o={})=>icon('walk',x,GY-88+(o.dy??0),o.s??250,o.c??INK,{flip:o.f??1});
// 글자: 왼쪽 위
const H1=(a,b,o={})=>{T(a,110,210,o.s??124,o.c??INK,{w:800});if(b)T(b,110,210+(o.s??124)*1.12,o.s2??o.s??124,o.c2??o.c??INK,{w:800})};
const tag=(s,dark)=>pill(s,W-60,48,dark?'#FFF3EA':INK,dark?'rgba(0,0,0,.28)':'rgba(255,255,255,.85)');
const src=(s,c=DIM)=>T(s,110,1036,26,c,{w:500,ls:-.01});
const think=(x,y,s)=>{g.save();g.font='800 84px PV';g.letterSpacing='-2.5px';const w=g.measureText(s).width;g.restore();panel(x,y,w+100,150,60,'#fff',.14);disc(x+90,y+176,17,'#fff');disc(x+66,y+212,10,'#fff');T(s,x+50,y+104,84,INK,{w:800})};
function info(x,y,ttl,sub,rows,hi){panel(x,y,760,150+rows.length*92,40);T(sub,x+44,y+56,28,'#767676',{w:500});T(ttl,x+43,y+108,50,INK,{w:700});rows.forEach(([k,v],i)=>{const yy=y+190+i*92;g.fillStyle='#E9E9E6';g.fillRect(x+44,yy-58,672,2);T(k,x+44,yy,34,'#767676',{w:600});i==hi?hl(v,x+240,yy,38,1):T(v,x+240,yy,38,i<hi?INK:'#B5B5B0',{w:600})})}
const ROW=[['1인분','1인분도 돼요'],['혼자 앉기','혼자 앉는 자리가 있어요'],['해 진 뒤','가로등 있는 큰길이에요']];
const brand=()=>{logo(W-250,86,3.6,INK);T('혼행',W-195,104,48,INK,{w:800,ls:-.05})};
function korea(cx,land,on,big,sc=1){map(cx,land,(i,p)=>{const o=on(i,p);return[o?(big??10):5,o||'rgba(0,0,0,.25)',1,o?(o==LIME?'rgba(188,253,147,.6)':'rgba(255,240,190,.55)'):null]})}
const NIGHT='#565A4B';
// 13~15: 왼쪽은 동네, 오른쪽은 서비스 구성 요소
const UP={soup:{n:'골목 국밥',k:'어느 작은 도시, 음식점',ph:'red',ox:-.1,ic:'meal',l:'1인분도 돼요',dur:'12:00~13:00, 1시간'},
 bake:{n:'강가 카페',k:'어느 작은 도시, 카페',ph:'wall',ox:0,ic:'cup',l:'창가에 1인석이 있어요',dur:'15:00~16:00, 1시간'},
 walk:{n:'물소리 산책길',k:'어느 작은 도시, 산책',ph:'green',ox:.1,ic:'pine',l:'오전에는 한산해요',dur:'10:00~11:00, 1시간'}};
const ask=(q,a,b)=>{T(q,114,160,54,DIM,{w:700});T(a,110,285,112,INK,{w:800});T(b,110,410,112,INK,{w:800})};
function ui1(){town(3117,.8,{l:.5,b:1},()=>{glow(2390,GY-150,520,.5);man(2790,{f:-1})});ask('1인분도 되나?','1인분도','돼요');
  T('혼자 밥 먹기 어색할 때',960,200,46,INK,{w:700});
  pcard(1040,590,330,UP.bake,{rot:-.05});pcard(1730,590,330,UP.walk,{rot:.05});pcard(1385,600,600,UP.soup,{h:1,hp:1});hand(1205,365,1);brand();pill('예시 정보',W-320,64,INK,'rgba(255,255,255,.85)')}
function ui2(){town(3117,.8,{l:.65,b:1,solo:1},()=>glow(2490,GY-150,520,.55));ask('다들 쳐다보나?','혼자 앉는','자리가 있어요');
  panel(900,170,940,850,44);R(946,206,130,58,29,INK);T('1일차',1011,245,27,'#fff',{w:700,al:'center'});R(1090,206,130,58,29,'#F3F3F1');T('2일차',1155,245,27,DIM,{w:600,al:'center'});
  [['10:00',310,1],['11:00',470],['12:00',510,1],['13:00',670],['14:00',710],['15:00',750,1],['16:00',910]].forEach(([s,y,b])=>{g.fillStyle='#E9E9E6';g.fillRect(1064,y,736,2);T(s,946,y+(b?30:9),b?27:21,b?INK:'#9A9A95',{w:b?700:500,ls:-.01})});
  block(1076,316,712,138,UP.walk,{hp:0});block(1076,756,712,138,UP.bake,{hp:0});
  g.save();g.translate(1432,585);g.rotate(-.018);g.translate(-1432,-585);block(1056,506,752,150,{...UP.soup,l:'혼자 앉는 자리가 있어요'},{hp:1,s:1.05});g.restore();hand(1770,640,1);brand();pill('예시 정보',W-320,64,INK,'rgba(255,255,255,.85)')}
function ui3(){town(4600,.8,{l:.75,h:1,lamp:1,sky:'#FFE3C4'},()=>man(4070));ask('밤길은 괜찮나?','이 길은','밤에도 밝아요');
  panel(900,170,940,850,44);g.save();g.beginPath();g.roundRect(900,170,940,850,44);g.clip();g.fillStyle='#FAFAF8';g.fillRect(900,170,940,620);g.strokeStyle='#DCE9EC';g.lineWidth=46;g.beginPath();g.moveTo(880,330);g.bezierCurveTo(1150,230,1300,360,1480,280);g.bezierCurveTo(1650,210,1750,290,1880,250);g.stroke();
  const P=[[1030,610],[1330,450],[1660,650]],pt=q=>{const m=q*2,i=Math.min(1,Math.floor(m)),f=m-i,A=P[i],Z=P[i+1];return[lerp(A[0],Z[0],f),lerp(A[1],Z[1],f)-Math.sin(f*Math.PI)*(i?-34:34)]};
  for(let i=0;i<4;i++){const[x,y]=pt(.66+i*.08);glow(x,y,130,.95,'188,253,147')}
  for(let i=0;i<=34;i++)disc(...pt(i/34),5,INK);
  for(let i=0;i<4;i++){const[x,y]=pt(.66+i*.08);icon('lamp',x+34,y-78,140,BRICK)}
  const[mx,my]=pt(.76);icon('walk',mx-24,my+70,130,INK);
  P.forEach(([x,y],i)=>{disc(x,y,36,INK);T(String(i+1),x,y+13,36,'#fff',{w:700,al:'center'});T(['골목 국밥','강가 카페','숙소'][i],x,y+82,32,INK,{w:700,al:'center'})});g.restore();
  [['숙소까지','걸어서 9분',850],['해 진 뒤','가로등 있는 큰길이에요',940]].forEach(([k,v,y],i)=>{T(k,950,y+12,34,'#767676',{w:600});i?hl(v,1140,y+12,38,1):T(v,1140,y+12,38,INK,{w:600})});brand();pill('예시 정보',W-320,64,INK,'rgba(255,255,255,.85)')}
const F=[
 ()=>{town(400,1.12,{l:.5,sch:k=>[1,8,10,15].includes(k)?1:0,a:.5,b:.5});H1('학교가 문을 닫고')},
 ()=>{town(2030,1.12,{l:.32,a:.15,aSh:.3,b:.35});H1('가게가 문을 닫고')},
 ()=>{town(4230,1.12,{l:.15},()=>{bus(5010,.35,.8)});H1('버스가 줄어듭니다')},
 ()=>{town(2500,.42,{l:0});g.fillStyle='rgba(70,74,60,.62)';g.fillRect(0,0,W,H);T('지방소멸도시',W/2,480,270,WHITE,{w:800,al:'center',ls:-.05})},
 ()=>{bg(STONE);korea(1440,NIGHT,(i)=>i%9<4?'#FFF0BE':0,8);T('전국 시군구',110,400,84,DIM,{w:700});T('절반이',104,590,190,INK,{w:800});T('넘습니다',104,790,190,INK,{w:800});src('229곳 중 129곳. 산업연구원, 2026. 12. / 불빛의 위치는 실제와 달라요')},
 ()=>{town(4300,1.12,{l:.12,lamp:0},()=>{glow(4900,GY-90,420,.7);bus(4930,.9);man(4400,{f:-1})});H1('그래도, 찾아오는','사람이 있습니다',{s:112})},
 ()=>{town(3200,1.12,{l:.28},()=>man(3500,{f:-1}));H1('조용하다.','혼자 쉬기 딱 좋네',{s:112})},
 ()=>{town(2560,1.25,{l:.28,b:.62},()=>man(2790,{f:-1,s:270}));think(1090,130,'근데, 1인분도 되나?')},
 ()=>{town(2470,1.55,{l:.28,b:.62,pairs:1},()=>man(2740,{f:-1,s:250}));think(1130,70,'다들 쳐다보나?')},
 ()=>{town(3860,1.12,{l:0,lamp:0},()=>man(3560,{s:250,c:WHITE}));g.fillStyle='rgba(70,74,60,.42)';g.fillRect(0,0,W,H);g.save();g.translate(960,GY+20);g.scale(1.12,1.12);g.translate(-3860,-GY-20);man(3560,{c:WHITE});g.restore();think(560,250,'밤길은 괜찮나?')},
 ()=>{town(4420,1.12,{l:.08},()=>{bus(5010,.9,1,1);man(4600,{s:240})});H1('몰라서,','그냥 돌아갑니다')},
 ()=>{bg(LIME);logo(590,520,23,INK);T('혼행',890,530,270,INK,{w:800,ls:-.05});T('혼자여도 괜찮은지, 미리 알고 갑니다',902,650,54,INK,{w:700})},
 ()=>ui1(),
 ()=>ui2(),
 ()=>ui3(),
 ()=>{town(3230,.51,{l:1,a:1,aSh:1,b:1,solo:1,h:1,lamp:1,sch:()=>0},()=>{bus(5080,1);man(4420,{f:-1});man(3960,{f:-1});man(3110,{f:-1});man(1950,{f:-1})});H1('혼자 와서, 먹고, 자고,','다시 옵니다',{s:108});tag('예시 화면')},
 ()=>{bg(BRICK);const pick=DOT.map((p,i)=>i).filter(i=>i%9==0).slice(0,10);korea(1440,'#7F3717',i=>pick.includes(i)?LIME:0,17);T('시드 3억 원으로',110,330,92,'#FFF3EA',{w:700});T('첫 10개 도시를',104,490,150,LIME,{w:800});T('엽니다',104,650,150,LIME,{w:800});['서비스 출시','혼자 여행 정보 확인','지역 가게와 여행 지원금 연결'].forEach((s,i)=>{disc(130,772+i*68,9,LIME);T(s,160,787+i*68,42,'#FFF3EA',{w:600})});tag('예시 수치',1);T('불빛의 위치는 실제와 달라요',110,1036,26,'#F0CDB9',{w:500,ls:-.01})},
 ()=>{bg('#FFF3DC');blob(1500,1160,560,3);korea(1440,BRICK,()=>LIME,10);T('사라질 도시를',110,380,100,DIM,{w:700});T('가고 싶은',104,560,180,INK,{w:800});T('도시로',104,750,180,INK,{w:800});logo(150,900,4.6,INK);T('혼행',212,922,62,INK,{w:800,ls:-.05});tag('예시 화면')},
];
const tag2=()=>pill('예시 정보',W-60,150,INK,'rgba(255,255,255,.85)');
const CAP=[['0~2초','창문의 불이 하나씩 꺼지고 아이들 소리가 멈춰요'],['2~4초','옆 골목 가게의 셔터가 내려가요'],['4~6초','정류장에서 버스가 멀어지고 다음 차는 안 와요'],['6~9초','화면이 멀어지며 방금 본 동네 전체가 보여요'],['9~12초','동네가 지도의 한 점이 되고, 다른 불도 꺼져요'],['12~16초','다시 그 정류장. 버스가 와서 한 사람이 내려요'],['16~19초','같은 골목을 천천히 걸어요'],['19~21초','불이 켜진 국밥집 앞에서 멈칫해요'],['21~23초','창 너머에는 둘씩 앉은 손님뿐이에요'],['23~26초','해가 지고, 가로등은 꺼져 있어요'],['26~30초','왔던 정류장으로 돌아가 버스를 타요'],['30~33초','버스가 떠난 자리에 혼행이 나와요'],['33~37초','장소 카드가 커지며 답해요. 국밥집에 불이 켜져요'],['37~41초','카드를 일정표에 끌어다 놓아요. 창가 자리가 보여요'],['41~46초','일정이 지도 위의 길이 되고, 가로등이 켜져요'],['46~50초','다음 사람이 내리고, 닫혔던 빵집도 열려요'],['50~55초','동네가 다시 지도의 점이 되고, 열 곳이 켜져요'],['55~60초','꺼졌던 지도 전체가 밝아지며 끝나요']];
function draw(n){n=Math.round(n);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
  if(n<18){F[n]();return}
  const pg=n-20,main=g,im=[];for(let i=0;i<6;i++){const c=mk(W,H);g=c.getContext('2d');F[pg*6+i]();im.push(c)}g=main;bg('#F3F3F1');
  im.forEach((c,i)=>{const x=30+(i%3)*630,y=30+Math.floor(i/3)*525,k=pg*6+i;g.save();g.beginPath();g.roundRect(x,y,600,337.5,18);g.clip();g.imageSmoothingQuality='high';const h=mk(1200,675),q=h.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,0,0,1200,675);g.drawImage(h,x,y,600,337.5);g.restore();
    T((k+1)+'. '+CAP[k][0],x+4,y+388,32,INK,{w:800});T(CAP[k][1],x+4,y+432,25.5,'#55564C',{w:500,ls:-.02})})}
async function load(){await Promise.all([700,800,600,500].map(w=>document.fonts.load(w+' 40px PV','혼행')));
  for(const n of['leaf','wall','red','blue','green']){const im=new Image();im.src=ASSET[n];await im.decode();
    for(const[k,f]of[['G','grayscale(1) brightness(1.12)'],['C',n=='leaf'?'brightness(1.5) saturate(1.2)':'brightness(1.06) saturate(1.1)']]){const c=mk(im.width,im.height),x=c.getContext('2d');x.filter=f;x.drawImage(im,0,0);IMG[n+k]=c}}
  draw(0);window.READY=true}
