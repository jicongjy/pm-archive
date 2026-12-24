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
function stop(x,l){R(x,GY-330,14,330,4,mix('#7C7E73','#3A3D31',l));disc(x+7,GY-350,56,mix('#A3A498','#A14B29',l));T('버스',x+7,GY-338,34,'#FFF7EA',{w:800,al:'center'});R(x+70,GY-90,230,20,8,mix('#8B8D81','#8A5A33',l));R(x+90,GY-70,14,70,3,mix('#8B8D81','#8A5A33',l));R(x+266,GY-70,14,70,3,mix('#8B8D81','#8A5A33',l))}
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
  lamps([3650,3930,4210],st.lamp??0);stop(4460,l);f&&f();g.restore()}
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
const F=[
 ()=>{town(690,1.12,{l:.5,sch:k=>[1,8,10,15].includes(k)?1:0,a:.5,b:.5});H1('학교가 문을 닫고')},
 ()=>{town(2030,1.12,{l:.32,a:.15,aSh:.3,b:.35});H1('가게가 문을 닫고')},
 ()=>{town(4230,1.12,{l:.15},()=>{bus(5010,.35,.8)});H1('버스가 줄어듭니다')},
 ()=>{town(2500,.42,{l:0});g.fillStyle='rgba(70,74,60,.62)';g.fillRect(0,0,W,H);T('지방소멸도시',W/2,480,270,WHITE,{w:800,al:'center',ls:-.05})},
 ()=>{bg(STONE);korea(1440,NIGHT,(i)=>i%5==0?'#FFF0BE':0,8);T('전국 시군구',110,400,84,DIM,{w:700});T('절반이',104,590,190,INK,{w:800});T('넘습니다',104,790,190,INK,{w:800});src('229곳 중 129곳. 산업연구원, 2026. 12. / 불빛의 위치는 실제와 달라요')},
 ()=>{town(4300,1.12,{l:.12,lamp:0},()=>{glow(4900,GY-90,420,.7);bus(4930,.9);man(4400,{f:-1})});H1('그래도, 찾아오는','사람이 있습니다',{s:112})},
 ()=>{town(3200,1.12,{l:.28},()=>man(3500,{f:-1}));H1('조용하다.','혼자 쉬기 딱 좋네',{s:112})},
 ()=>{town(2560,1.25,{l:.28,b:.42},()=>man(2790,{f:-1,s:270}));think(1090,130,'근데, 1인분도 되나?')},
 ()=>{town(2470,1.55,{l:.28,b:.42,pairs:1},()=>man(2740,{f:-1,s:250}));think(1130,70,'다들 쳐다보나?')},
 ()=>{town(3860,1.12,{l:0,lamp:0},()=>man(3560,{s:250,c:WHITE}));g.fillStyle='rgba(70,74,60,.42)';g.fillRect(0,0,W,H);g.save();g.translate(960,GY+20);g.scale(1.12,1.12);g.translate(-3860,-GY-20);man(3560,{c:WHITE});g.restore();think(560,250,'밤길은 괜찮나?')},
 ()=>{town(4420,1.12,{l:.08},()=>{bus(5010,.9,1,1);man(4600,{s:240})});H1('몰라서,','그냥 돌아갑니다')},
 ()=>{bg(LIME);logo(590,520,23,INK);T('혼행',890,530,270,INK,{w:800,ls:-.05});T('혼자여도 괜찮은지, 미리 알고 갑니다',902,650,54,INK,{w:700})},
 ()=>{town(2250,1.12,{l:.45,b:1},()=>{glow(2390,GY-150,520,.5);man(2790,{f:-1})});info(110,120,'골목 국밥','어느 작은 도시, 음식점',ROW,0);brand();tag2()},
 ()=>{town(2250,1.12,{l:.65,b:1,solo:1},()=>{glow(2490,GY-150,520,.55)});info(110,120,'골목 국밥','어느 작은 도시, 음식점',ROW,1);brand();tag2()},
 ()=>{town(3700,1.12,{l:.75,h:1,lamp:1,sky:'#FFE3C4'},()=>man(4060));info(110,120,'저녁 산책길','어느 작은 도시, 산책',ROW,2);brand();tag2()},
 ()=>{town(2920,.6,{l:1,a:1,aSh:1,b:1,solo:1,h:1,lamp:1,sch:()=>0},()=>{bus(5080,1);man(4420,{f:-1});man(3960,{f:-1});man(3110,{f:-1});man(1950,{f:-1})});H1('혼자 와서, 먹고, 자고,','다시 옵니다',{s:108});tag('예시 화면')},
 ()=>{bg(BRICK);const pick=DOT.map((p,i)=>i).filter(i=>i%9==0).slice(0,10);korea(1440,'#7F3717',i=>pick.includes(i)?LIME:0,17);T('시드 3억 원으로',110,330,92,'#FFF3EA',{w:700});T('첫 10개 도시를',104,490,150,LIME,{w:800});T('엽니다',104,650,150,LIME,{w:800});['서비스 출시','혼자 여행 정보 확인','지역 가게와 여행 지원금 연결'].forEach((s,i)=>{disc(130,772+i*68,9,LIME);T(s,160,787+i*68,42,'#FFF3EA',{w:600})});tag('예시 수치',1);T('불빛의 위치는 실제와 달라요',110,1036,26,'#F0CDB9',{w:500,ls:-.01})},
 ()=>{bg('#FFF3DC');blob(1500,1160,560,3);korea(1440,BRICK,()=>LIME,10);T('사라질 도시를',110,380,100,DIM,{w:700});T('가고 싶은',104,560,180,INK,{w:800});T('도시로',104,750,180,INK,{w:800});logo(150,900,4.6,INK);T('혼행',212,922,62,INK,{w:800,ls:-.05});tag('예시 화면')},
];
const tag2=()=>pill('예시 정보',W-60,150,INK,'rgba(255,255,255,.85)');
const CAP=[['0~2초','창문의 불이 하나씩 꺼지고 아이들 소리가 멈춰요'],['2~4초','옆 골목 가게의 셔터가 내려가요'],['4~6초','정류장에서 버스가 멀어지고 다음 차는 안 와요'],['6~9초','화면이 멀어지며 방금 본 동네 전체가 보여요'],['9~12초','동네가 지도의 한 점이 되고, 다른 불도 꺼져요'],['12~16초','다시 그 정류장. 버스가 와서 한 사람이 내려요'],['16~19초','같은 골목을 천천히 걸어요'],['19~21초','불이 켜진 국밥집 앞에서 멈칫해요'],['21~23초','창 너머에는 둘씩 앉은 손님뿐이에요'],['23~26초','해가 지고, 가로등은 꺼져 있어요'],['26~30초','왔던 정류장으로 돌아가 버스를 타요'],['30~33초','버스가 떠난 자리에 혼행이 나와요'],['33~37초','같은 국밥집 앞. 카드가 답하자 가게가 밝아져요'],['37~41초','창가에 혼자 앉는 자리가 보여요'],['41~46초','걱정했던 골목에 가로등이 차례로 켜져요'],['46~50초','다음 사람이 내리고, 닫혔던 빵집도 열려요'],['50~55초','동네가 다시 지도의 점이 되고, 열 곳이 켜져요'],['55~60초','꺼졌던 지도 전체가 밝아지며 끝나요']];
function draw(n){n=Math.round(n);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
  if(n<18){F[n]();return}
  const pg=n-20,main=g,im=[];for(let i=0;i<6;i++){const c=mk(W,H);g=c.getContext('2d');F[pg*6+i]();im.push(c)}g=main;bg('#F3F3F1');
  im.forEach((c,i)=>{const x=30+(i%3)*630,y=30+Math.floor(i/3)*525,k=pg*6+i;g.save();g.beginPath();g.roundRect(x,y,600,337.5,18);g.clip();g.imageSmoothingQuality='high';const h=mk(1200,675),q=h.getContext('2d');q.imageSmoothingQuality='high';q.drawImage(c,0,0,1200,675);g.drawImage(h,x,y,600,337.5);g.restore();
    T((k+1)+'. '+CAP[k][0],x+4,y+388,32,INK,{w:800});T(CAP[k][1],x+4,y+432,25.5,'#55564C',{w:500,ls:-.02})})}
