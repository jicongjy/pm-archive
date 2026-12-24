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
    if(o.pairs>0)[0,1,2].forEach(i=>[-1,1].forEach(k=>icon('meal',x+292+i*120+k*25,GY-134,58*o.pairs,'#5F6156')));
    if(o.solo>0){icon('meal',x+410,GY-140,84*o.solo,'#A14B29')}g.restore()}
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
// ===== 60초 한 흐름. t는 전체 시간 =====
const kf=(t,K,e=ioC)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const[a,v]=K[i-1],[b,w]=K[i];return lerp(v,w,e((t-a)/(b-a)))}return K[K.length-1][1]};
const soft=p=>{const k=.12;return p<k?p*p/(2*k)/(1-k):p>1-k?1-(1-p)*(1-p)/(2*k)/(1-k):(p-k/2)/(1-k)}; // 걷기: 처음과 끝만 부드럽게
const wide=(cx,z,f)=>{g.save();g.translate(960,GY+20);g.scale(z,z);g.translate(-cx,-GY-20);f();g.restore()};
const iris=(x,y,r,f)=>{if(r<=0)return;g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();f();g.restore()};
// 걷는 사람: 움직인 거리만큼 다리가 움직인다
const HEAD=new Path2D(ICON.walk[0]),BODY=new Path2D('M121 61 145 63 160 79 166 101 185 112 180 126 153 119 143 101 137 142 98 142 96 128 104 91 91 103 85 128 70 124 75 94 96 71Z');
function walker(x,go,dir,c=INK,s=250,a=1){if(a<=0)return;const k=s/256,ph=x/215*Math.PI*2*dir,legs=[0,Math.PI].map(o=>{const th=.56*Math.sin(ph+o)*go+(o?-.07:.07)*(1-go),kn=.85*Math.max(0,Math.cos(ph+o))*go,A=[Math.sin(th)*44,Math.cos(th)*44],B=[A[0]+Math.sin(th-kn)*44,A[1]+Math.cos(th-kn)*44];return{A,B,kn}});
  const low=Math.max(...legs.map(l=>l.B[1]));g.save();g.globalAlpha*=a;g.translate(x,GY+22);g.scale(dir*k,k);g.translate(-118,-(136+low+12));g.fillStyle=c;g.fill(HEAD);g.fill(BODY);
  for(const{A,B,kn}of legs){g.save();g.translate(118,136);poly([[-15,-6],[15,-6],[A[0]+11,A[1]+3],[A[0]-11,A[1]]],c);poly([[A[0]-11,A[1]-7],[A[0]+11,A[1]-7],[B[0]+7,B[1]+4],[B[0]-8,B[1]+4]],c);g.translate(B[0],B[1]);g.rotate(kn*.5);poly([[-9,-5],[8,-7],[27,3],[24,13],[-9,12]],c);g.restore()}g.restore()}
const person=(f,t,c,a=1)=>{const x=f(t),v=(f(t+.03)-f(t-.03))/.06;let d=Math.sign(v);if(Math.abs(v)<2){d=0;for(let u=t;u>t-6&&!d;u-=.1){const q=f(u)-f(u-.1);if(Math.abs(q)>.5&&Math.abs(q)<120)d=Math.sign(q)}}walker(x,clamp(Math.abs(v)/160),d||-1,c,250,a)};
const manX=t=>t<23?lerp(4730,2790,soft(prog(t,13.3,5.9))):t<25.7?lerp(2790,3560,soft(prog(t,22.9,1.75))):t<33?lerp(3560,4760,soft(prog(t,25.7,2.9))):t<37.2?lerp(3560,2790,soft(prog(t,33,2.4))):t<41?lerp(2790,2205,soft(prog(t,37.2,1.6))):t<46?lerp(3450,4070,soft(prog(t,41.8,3.8))):lerp(4070,3110,soft(prog(t,46,3.4)));
const manA=t=>t<13.3||(t>28.6&&t<33)?0:t<14?prog(t,13.4,.25):t>28&&t<29?1-prog(t,28.3,.22):t<37.2?1:t<41?1-prog(t,38.5,.25):t<41.5?0:1;
const busX=t=>t<12?lerp(4960,6100,inC(prog(t,4.3,1.6))):t<20?t<14.7?lerp(2900,4960,outC(prog(t,12,1.35))):lerp(4960,6300,inC(prog(t,14.7,1.5))):t<28.75?lerp(3000,5010,outC(prog(t,26.3,1.6))):lerp(5010,6600,inC(prog(t,28.75,1.35)));
const cam=t=>{if(t<12)return[kf(t,[[0,380],[1.7,410],[2.4,2020],[3.75,2050],[4.45,4230],[6.1,4240],[7.1,2500],[9.5,2500]]),kf(t,[[0,1.12],[6.1,1.12],[7.1,.42],[9.5,.38]])];
  if(t<22.8)return[lerp(lerp(4300,manX(t)-260,ioC(prog(t,14.2,1.7))),2470,ioC(prog(t,20.75,.7))),kf(t,[[18.4,1.12],[19.3,1.25],[20.75,1.25],[21.45,1.55]])];
  if(t<32)return[kf(t,[[22.8,2470],[24.3,3860],[25.8,3860],[27.2,4420]]),kf(t,[[22.8,1.55],[24.1,1.12]])];
  return[kf(t,[[41,3117],[42.1,4600],[45.6,4600],[46.8,3230]]),kf(t,[[45.6,.8],[46.8,.51]])]};
const SO=[5,2,11,14,0,7,9,12,1,6,15,8,10,13];
function world(t){const[cx,z]=cam(t),night=kf(t,[[22.9,0],[24.1,1],[25.7,1],[26.9,.12],[29,.12]]),fog=t<12?ioC(prog(t,6.3,.8)):0;
  const st={l:kf(t,[[0,.8],[1.9,.5],[3.7,.32],[4.6,.15],[6.4,.15],[7,0],[11,0],[11.2,.12],[16,.18],[17.5,.28],[23,.28],[24.2,0],[25.8,0],[27,.08],[31,.08],[31.5,.32],[34.6,.32],[35.3,.5],[38.6,.5],[39.3,.65],[41,.65],[42.2,.75],[46,.75],[47.2,1]]),
   sch:t<12?k=>{const i=SO.indexOf(k);return 1-prog(t,.25+i*.1,.09)}:()=>0,
   a:kf(t,[[2.3,.6],[3.5,.12],[30,.12],[33,.3],[47.1,.3],[47.7,1]]),aSh:t<12?1-ioC(prog(t,2.35,1.15)):bounce(prog(t,47.2,.7)),
   b:kf(t,[[2,.5],[4,.35],[6,.3],[7,0],[11,0],[11.2,.3],[18,.62],[23,.62],[24,.2],[31,.2],[34.5,.25],[34.95,1]]),
   pairs:t<30?prog(t,20.7,.3):0,solo:t>33?spring(t,38.75,9,9):0,
   h:kf(t,[[41.3,0],[42,1]]),lamp:t<33?0:[0,1,2].map(i=>{const p=prog(t,43+i*.32,.3);return p<.35?p*1.6:p<.5?.25:p}),sky:mix('#FFF3DC','#FFE3C4',kf(t,[[41,0],[42,1],[46,1],[47.2,0]]))};
  st.sky='#'+st.sky.match(/\d+/g).map(v=>(+v).toString(16).padStart(2,'0')).join('');
  town(cx,z,st,()=>{if(t>33&&t<41.6)glow(2390,GY-150,520,.5*prog(t,34.6,.4));if(t>47){glow(1670,GY-150,460,.4*prog(t,47.4,.5));glow(2995,GY-150,420,.4*prog(t,47.9,.5))}});
  if(t>3.8&&t<7)for(let i=0;i<6;i++){const u=(t-3.8)*(520+i*70)-i*240-100;g.save();g.translate(u,820+i*26+Math.sin(t*4+i)*30);g.rotate(t*3+i);poly([[-13,-4],[3,-9],[14,2],[-2,8]],i%2?'#A5835A':'#8E9083');g.restore()}
  if(night>0||fog>0){g.fillStyle=`rgba(70,74,60,${Math.max(night*.42,fog*.62)})`;g.fillRect(0,0,W,H)}
  wide(cx,z,()=>{
   if(manA(t)>0)person(manX,t,mix(INK,WHITE,prog(night,.4,.15)),manA(t));
   if((t>3.7&&t<6)||(t>12&&t<16.3)||(t>26.2&&t<30.2)){const bx=busX(t);glow(bx,GY-90,440,t<7?.2:.6);bus(bx,t<7?.35:.9)}
   if(t>46){const N=[[47.5,3960,2.3],[48.3,4400,1.3]];N.forEach(([s,x,d])=>t>s&&person(u=>lerp(4900,x,soft(prog(u,s,d))),t,INK,prog(t,s+.1,.3)));person(u=>lerp(1150,1950,soft(prog(u,46.6,2.8))),t,INK);bus(lerp(6000,4990,outC(prog(t,46.4,1.1))),1,1,-1)}});
}
function say(a,b,t,s,e,o={}){const z=o.s??124,c=o.c??INK;L(a,110,210,z,c,t,s,{w:800,out:e});if(b)L(b,110,210+z*1.12,z,c,t,s+(o.gap??.3),{w:800,out:e})}
function bubble(x,y,s,t,at,end){const p=spring(t,at,9,10)*(1-inC(prog(t,end,.22)));if(p<=.01)return;g.save();g.translate(x+66,y+212);g.scale(p,p);g.translate(-x-66,-y-212);think(x,y,s);g.restore()}
const qa=(q,a,b,t,s,at,e)=>{L(q,114,160,54,DIM,t,s,{w:700,out:e});L(a,110,285,112,INK,t,at,{w:800,out:e});L(b,110,410,112,INK,t,at+.14,{w:800,out:e})};
const PT=q=>{const P=[[1030,610],[1330,450],[1660,650]],m=clamp(q)*2,i=Math.min(1,Math.floor(m)),f=m-i,A=P[i],Z=P[i+1];return[lerp(A[0],Z[0],f),lerp(A[1],Z[1],f)-Math.sin(f*Math.PI)*(i?-34:34)]};
// 33~46초: 카드가 일정 칸이 되고, 일정이 지도의 번호가 된다
function demo(t){
  qa('1인분도 되나?','1인분도','돼요',t,33.6,34.7,36.75);qa('다들 쳐다보나?','혼자 앉는','자리가 있어요',t,37.1,38.7,40.8);qa('밤길은 괜찮나?','이 길은','밤에도 밝아요',t,41.4,43.2,45.5);
  const up=spring(t,36.75,7,5)-inC(prog(t,45.55,.5)),mapP=ioC(prog(t,41,.7));
  if(t<37.4){L('혼자 밥 먹기 어색할 때',960,200,46,INK,t,33.8,{w:700,out:36.4});
   const o=inC(prog(t,36.4,.4)),i1=spring(t,33.95,8,7),i2=spring(t,34.1,8,7);
   if(t>33.95)pcard(1040-o*200,590+(1-i1)*700+o*800,330,UP.bake,{rot:-.05-o*.3});if(t>34.1)pcard(1730+o*200,590+(1-i2)*700+o*800,330,UP.walk,{rot:.05+o*.3})}
  if(up>0){g.save();g.translate(0,(1-up)*960);panel(900,170,940,850,44);
   const sa=1-prog(t,41,.35);
   if(sa>0){g.save();g.globalAlpha=sa;R(946,206,130,58,29,INK);T('1일차',1011,245,27,'#fff',{w:700,al:'center'});R(1090,206,130,58,29,'#F3F3F1');T('2일차',1155,245,27,DIM,{w:600,al:'center'});
    [['10:00',310,1],['11:00',470],['12:00',510,1],['13:00',670],['14:00',710],['15:00',750,1],['16:00',910]].forEach(([s,y,b])=>{g.fillStyle='#E9E9E6';g.fillRect(1064,y,736,2);T(s,946,y+(b?30:9),b?27:21,b?INK:'#9A9A95',{w:b?700:500,ls:-.01})});
    if(t>37.5&&t<38.5){g.globalAlpha=sa*(prog(t,37.5,.2)-prog(t,38.35,.15));R(1076,516,712,138,22,'#E4FACF')}g.restore();
    [[UP.walk,316,37.05],[UP.bake,756,37.2]].forEach(([d,y,s])=>{const p=spring(t,s,9,7);if(t>s)block(1076,y,712,138,d,{a:sa*prog(t,s,.15),s:.85+.15*p})})}
   if(t>41){g.save();g.globalAlpha=prog(t,41.2,.4);g.beginPath();g.roundRect(900,170,940,850,44);g.clip();g.fillStyle='#FAFAF8';g.fillRect(900,170,940,620);g.strokeStyle='#DCE9EC';g.lineWidth=46;g.lineCap='butt';g.beginPath();g.moveTo(880,330);g.bezierCurveTo(1150,230,1300,360,1480,280);g.bezierCurveTo(1650,210,1750,290,1880,250);g.stroke();
    const ln=ioC(prog(t,41.8,1));for(let i=0;i<4;i++){const[x,y]=PT(.66+i*.08);glow(x,y,130,.95*prog(t,43+i*.25,.3),'188,253,147')}
    for(let i=0;i<=34;i++)if(i/34<=ln)disc(...PT(i/34),5,INK);
    for(let i=0;i<4;i++){const[x,y]=PT(.66+i*.08),p=spring(t,43+i*.25,9,10);if(t>43+i*.25)icon('lamp',x+34,y-78+(1-p)*30,140*p,BRICK)}
    const[mx,my]=PT(kf(t,[[42.7,.53],[45.4,.93]],soft));if(t>42.6){g.save();g.translate(mx-10,my+12);g.scale(.5,.5);g.translate(-(mx+my)*2.2,-GY-22);walker((mx+my)*2.2,.95*(t<45.4),1,INK,250,prog(t,42.6,.2));g.restore()}
    g.restore();
    [['숙소까지','걸어서 9분',850,42.7],['해 진 뒤','가로등 있는 큰길이에요',940,43.5]].forEach(([k,v,y,s],i)=>{const a=prog(t,s,.25);if(a<=0)return;g.save();g.globalAlpha*=a;g.translate(0,(1-outC(a))*24);T(k,950,y+12,34,'#767676',{w:600});i?hl(v,1140,y+12,38,outC(prog(t,s+.25,.4))):T(v,1140,y+12,38,INK,{w:600});g.restore()});
    // 일정 칸이 번호로 줄어든다
    const P=[[1030,610],[1330,450],[1660,650]],from=[[1432,585],[1432,825],null],nm=['골목 국밥','강가 카페','숙소'];
    P.forEach(([x,y],i)=>{const f=from[i];if(f){const sp=ioC(prog(t,41,.4)),w=lerp(712,72,sp),h=lerp(138,72,sp),cx=lerp(lerp(f[0],1240,sp),x,mapP),cy=lerp(f[1],y,mapP);panel(cx-w/2,cy-h/2,w,h,lerp(22,36,sp),mix('#FFFFFF',INK,prog(sp,.35,.5)),.13*(1-sp));T(nm[i],cx-w/2+38,cy-17,36,INK,{w:700,a:1-prog(sp,.1,.35)})}
      const p=f?prog(mapP,.75,.25):spring(t,42.7,9,10);if(p<=0||(!f&&t<42.7))return;if(!f)disc(x,y,36*p,INK);T(String(i+1),x,y+13,36,'#fff',{w:700,al:'center',a:p});T(nm[i],x,y+82,32,INK,{w:700,al:'center',a:p})})}
   g.restore()}
  // 국밥집 카드: 커지고, 담기고, 일정 칸으로 바뀐다
  const h=outC(prog(t,34.85,.45)),hp=t>35.6?spring(t,35.6,10,12):0;
  if(t>33.8&&t<37.3){const i=spring(t,33.8,8,7),grow=ioC(prog(t,34.3,.6)),sh=ioC(prog(t,36.6,.6));pcard(lerp(1385,1500,sh),lerp(600,460,sh)+(1-i)*800,lerp(lerp(330,600,grow),330,sh),UP.soup,{h,hp,a:1-prog(t,36.95,.3)})}
  if(t>36.95&&t<41){const d=ioC(prog(t,37.65,.75)),a=prog(t,36.95,.3);block(1076,lerp(400,516,d),712,138,{...UP.soup,l:'혼자 앉는 자리가 있어요'},{a,hp:outC(prog(t,38.75,.45)),s:lerp(lerp(.55,1.05,ioC(a)),1,spring(t,38.4,9,9))})}
  const hx=kf(t,[[34.9,1500],[35.45,1205],[36.3,1205],[36.95,1640],[37.65,1700],[38.4,1700]]),hy=kf(t,[[34.9,980],[35.45,352],[36.3,352],[36.95,500],[37.65,500],[38.4,610]]);
  hand(hx,hy,(t>35.5&&t<35.75)||(t>36.7&&t<38.4)?1:0,prog(t,34.9,.2)-prog(t,38.5,.2));
  const ba=1-prog(t,45.8,.3);if(t>33.5&&ba>0){g.save();g.globalAlpha=ba*prog(t,33.7,.3);pill('예시 정보',W-320,64,INK,'rgba(255,255,255,.85)');g.restore()}}
const HP=mp(HAD,1440),FAR=2100;
const LIT=DOT.map((p,i)=>i).filter(i=>i%9==0).slice(0,10);
function map1(t){bg(STONE);map(1440,NIGHT,(i)=>{const keep=i%9>4,o=i==0?1:keep?0:prog(t,9.5+rnd(i+40)*1.35,.12),k=1-o;const c=Math.max(k,0);return[lerp(5,8,c),c>.5?'#FFF0BE':'rgba(0,0,0,.25)',1,c>.5?`rgba(255,240,190,.55)`:null]});
  L('전국 시군구',110,400,84,DIM,t,9.3,{w:700,out:11.65});L('절반이',104,590,190,INK,t,9.6,{w:800,out:11.65});L('넘습니다',104,790,190,INK,t,9.8,{w:800,out:11.65});
  T('229곳 중 129곳. 산업연구원, 2026. 12. / 불빛의 위치는 실제와 달라요',110,1036,28,DIM,{w:500,ls:-.01,a:prog(t,9.6,.3)-prog(t,11.6,.25)})}
function map2(t){bg(BRICK);const c=ioC(prog(t,54.95,.95));if(c>0){disc(...HP,c*FAR,'#FFF3DC');iris(...HP,c*FAR,()=>blob(1500,1160+(1-outC(prog(t,55.5,1)))*420,560,t*.6))}
  map(1440,mix('#7F3717','#A14B29',c),(i,p)=>{const k=LIT.indexOf(i);let q=k<0?0:k==0?1:spring(t,51.1+k*.16,9,10);if(k>0&&t<51.1+k*.16)q=0;const d=Math.hypot((p[0]-HAD[0])*144,(p[1]-HAD[1])*174),s=55.5+d/330,r=t>s?spring(t,s,8,9):0,on=Math.max(q,r);return[on>0?lerp(5,lerp(17,10,c),on):5,on>0?LIME:'rgba(0,0,0,.25)',1,on>0?'rgba(188,253,147,.6)':null]});
  const e=54.6;L('시드 3억 원으로',110,330,92,'#FFF3EA',t,50.5,{w:700,out:e});L('첫 10개 도시를',104,490,150,LIME,t,50.95,{w:800,out:e});L('엽니다',104,650,150,LIME,t,51.15,{w:800,out:e});
  ['서비스 출시','혼자 여행 정보 확인','지역 가게와 여행 지원금 연결'].forEach((s,i)=>{const a=52.1+i*.35;if(t>a)disc(130,772+i*68,9*spring(t,a)*(1-prog(t,e,.25)),LIME);L(s,160,787+i*68,42,'#FFF3EA',t,a,{w:600,out:e})});
  if(t<54.9)T('불빛의 위치는 실제와 달라요',110,1036,28,'#F0CDB9',{w:500,ls:-.01,a:prog(t,51,.3)-prog(t,54.6,.25)});
  L('사라질 도시를',110,380,100,DIM,t,55.6,{w:700});L('가고 싶은',104,560,180,INK,t,56.7,{w:800});L('도시로',104,750,180,INK,t,56.9,{w:800});
  if(t>57.9){const p=spring(t,57.9,9,9);logo(150,900,4.6*p,INK);L('혼행',212,922,62,INK,t,58.05,{w:800,ls:-.05})}
  c>.5?tag('예시 화면'):tag('예시 수치',1)}
function lime(t){bg(LIME);const u=t-30.1;dust(u+2,'#AEEF85',1);if(t<32.45)shards(u);L('혼자여도 괜찮은지, 미리 알고 갑니다',902,650,54,INK,t,31.35,{w:700,out:32.4})}
function shards(t){const cx=590,cy=520,s=23,N=7;for(let i=0;i<N+1;i++){if(t<.1+i*.08)continue;const q=1-spring(t,.1+i*.08,7,7),an=rnd(i+2)*6.28;g.save();g.translate(cx+Math.cos(an)*700*q,cy+Math.sin(an)*700*q);g.rotate(q*(rnd(i)-.5)*4);g.scale(s,s);g.translate(-14,-14.2);g.fillStyle=INK;if(i==N)g.fill(LOGO[0]);else{const a=i/N*Math.PI*2,b=(i+1.015)/N*Math.PI*2;g.beginPath();g.moveTo(14,16.8);g.arc(14,16.8,14,a,b);g.closePath();g.clip();g.fill(LOGO[1],'evenodd')}g.restore()}
  L('혼행',890,530,270,INK,t,.8,{w:800,ls:-.05})}
function draw(t){t=clamp(t,0,DUR-1e-4);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
  if(t<9.4){const p=ioC(prog(t,8.65,.7));if(p>0)map1(t);const f=()=>{world(t);say('학교가 문을 닫고',0,t,.1,1.6);say('가게가 문을 닫고',0,t,2.15,3.65);say('버스가 줄어듭니다',0,t,4.2,5.95);
     [...'지방소멸도시'].forEach((c,i)=>L(c,W/2+(i-2.5)*246,480,270,WHITE,t,7+i*.09,{w:800,al:'center',out:8.7}))};p>0?iris(lerp(960,HP[0],p),lerp(540,HP[1],p),lerp(1120,0,p),f):f()}
  else if(t<12.4){map1(t);const p=ioC(prog(t,11.65,.75));if(p>0)iris(lerp(HP[0],960,p),lerp(HP[1],540,p),p*1120,()=>world(Math.max(t,12)))}
  else if(t<30.6){world(t);say('그래도, 찾아오는','사람이 있습니다',t,12.6,15.6,{s:112});say('조용하다.','혼자 쉬기 딱 좋네',t,16.1,18.7,{s:112,gap:.7});
    bubble(1090,130,'근데, 1인분도 되나?',t,19.35,20.7);bubble(1130,70,'다들 쳐다보나?',t,21.45,22.75);bubble(560,250,'밤길은 괜찮나?',t,24.35,25.65);say('몰라서,','그냥 돌아갑니다',t,26.7,29.6,{gap:.6});
    const p=ioC(prog(t,29.8,.75));if(p>0)iris(1013,486,63+p*1500,()=>lime(t))}
  else if(t<50.5){const f=()=>{if(t<33.4){world(Math.max(t,33));const p=ioC(prog(t,32.55,.8));p<1&&iris(lerp(960,435,p),lerp(540,740,p),(1-p)*1130,()=>lime(t))}else world(t);
      if(t>=32.45&&t<49.8){const p=ioC(prog(t,32.55,.8));logo(lerp(590,W-250,p),lerp(520,86,p),lerp(23,3.6,p),INK);T('혼행',lerp(890,W-195,p),lerp(530,104,p),lerp(270,48,p),INK,{w:800,ls:-.05})}
      if(t>33.4&&t<46.3)demo(t);
      if(t>46.4){g.save();g.font='800 108px PV';g.letterSpacing='-3.24px';let x=110;[['혼자 와서,',46.7],['먹고,',47.3],['자고,',47.9]].forEach(([s,a])=>{L(s,x,210,108,INK,t,a,{w:800});x+=g.measureText(s+' ').width});g.restore();L('다시 옵니다',110,331,108,INK,t,48.5,{w:800});g.save();g.globalAlpha=prog(t,46.8,.3);pill('예시 화면',W-320,64,INK,'rgba(255,255,255,.85)');g.restore()}};
    if(t<31.9+.5&&t<32.45)lime(t);else{const p=ioC(prog(t,49.7,.75));if(p>0){map2(t);iris(lerp(960,HP[0],p),lerp(540,HP[1],p),(1-p)*1120,f)}else f()}}
  else map2(t)}
async function load(){await Promise.all([700,800,600,500].map(w=>document.fonts.load(w+' 40px PV','혼행')));
  for(const n of['leaf','wall','red','blue','green']){const im=new Image();im.src=ASSET[n];await im.decode();
    for(const[k,f]of[['G','grayscale(1) brightness(1.12)'],['C',n=='leaf'?'brightness(1.5) saturate(1.2)':'brightness(1.06) saturate(1.1)']]){const c=mk(im.width,im.height),x=c.getContext('2d');x.filter=f;x.drawImage(im,0,0);IMG[n+k]=c}}
  draw(0);window.READY=true}
