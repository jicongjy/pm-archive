/* 하루 뽑기 카드. 지역과 가게 이름은 뒤집기 전까지 숨기고, 그 하루에 실제로 있는 것 둘만 단서로 보여 준다.
   [그림, 단서 1, 단서 2]. 단서의 낱말은 코스 문장에 있어야 한다(tools/check.js가 본다) */
window.HH_CARDS={
k1:["tomb","국밥 한 그릇","백제 왕릉"],k2:["book","한옥 정원 홍차","주인 취향 책방"],k3:["bowl","짬뽕","AI 시인"],k4:["valley","절 아래 계곡","보리밥"],k5:["wall","백제 왕성","육회비빔밥"],k6:["pine","소나무 숲","두부전골"],k7:["temple","메밀 막국수","계룡산 계곡"],
cd1:["pizza","화덕 피자","얼음 창고"],cd2:["theater","옛 극장","추어탕"],cd3:["lotus","옛 초등학교","연못 둘레"],cd4:["lake","물에 잠긴 마을","넓은 호수"],cd5:["wine","감와인","옛 터널"],cd6:["market","오일장","돼지국밥"],cd7:["dolmen","옛 약방","고인돌"],
hd1:["hanok","한옥 14동","쌀빵"],hd2:["tea","산비탈 차밭","녹차 돈가스"],hd3:["pot","찻집 티코스","신라 때 차씨"],hd4:["clam","강가 소나무 숲","회덮밥"],hd5:["sky","수면 150m 위","재첩국"],hd6:["cairn","해발 850m 돌탑","산채비빔밥"],hd7:["burger","수제버거","소설 속 한옥"],
sc1:["cliff","절벽 위 누각","작은 도서관"],sc2:["sea","작은 항구","물막국수"],sc3:["bamboo","대숲길","해변"],sc4:["fish","아침 시장","곰치해장국"],sc5:["cable","바다 위 케이블카","토마토 파스타"],sc6:["stew","바닷가 사자","전복해물뚝배기"],sc7:["octo","문어소금빵","언덕 위 왕릉"],
yw1:["boat","배로 강 건너","보리밥"],yw2:["radio","옛 방송국","석탄카스테라"],yw3:["mask","아프리카 가면","칡국수"],yw4:["red","붉은 대나무","도토리묵밥"],yw5:["dawn","메밀전병","다슬기해장국"],yw6:["bend","한반도 모양 강","돌개구멍"],yw7:["rock","우뚝 선 바위","왕갈비탕"]};
(function(){
var C={cr:"#FBE8B8",lf:"#5F9E3E",lg:"#B9DFA0",rd:"#E2572B",bk:"#A14B29",br:"#7F3717",yl:"#FFD25E",or:"#F7B34C",sk:"#8CC4D6",nv:"#3E5C9A",ink:"#23261C",ml:"#FFF7EA",gy:"#8B9080",dg:"#3F7328"};
function r(x,y,w,h,c,q){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(q||0)+'" fill="'+c+'"/>'}
function o(x,y,a,b,c){return'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+(b||a)+'" fill="'+c+'"/>'}
function p(d,c){return'<path d="'+d+'" fill="'+c+'"/>'}
function s(d,c,w){return'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'}
function rep(n,f){for(var h="",i=0;i<n;i++)h+=f(i);return h}
/* 한 사람: 어느 그림에나 같은 모습으로 작게 서 있다 */
function me(x,y,k,c){k=k||1;c=c||C.ink;return'<g transform="translate('+x+' '+y+') scale('+k+')">'+o(0,-23,4.5,4.5,c)+p("M-5-17h10l3 11-3 1-2-6v11h-3v-7h-1v7h-3v-11l-2 6-3-1Z",c)+'</g>'}
function tree(x,y,k,c){return'<g transform="translate('+x+' '+y+') scale('+k+')">'+p("M-3 0-2-34h5L4 0Z",C.br)+o(0,-40,20,10,c||C.lf)+o(-9,-52,15,9,c||C.lf)+o(8,-60,15,9,c||C.lf)+o(-1,-70,12,8,c||C.lf)+'</g>'}
function roof(x,y,w,c){return p("M"+(x-w/2-12)+" "+(y+3)+"q14-3 22-22h"+(w-20)+"q8 19 22 22l-2 8q-"+(w/2+10)+"-9-"+(w+20)+" 0Z",c)}
function sun(x,y,q,c){return o(x,y,q,q,c||C.or)}
function steam(x,y,c){return s("M"+x+" "+y+"q-6-7 0-14t0-14M"+(x+16)+" "+y+"q-6-7 0-14t0-14",c,4)}
var A={
tomb:[C.cr,sun(122,38,15)+o(48,128,58,52,C.lf)+o(122,134,52,40,C.dg)+r(0,122,160,30,C.lg)+p("M34 124v-18a14 14 0 0 1 28 0v18Z",C.bk)+p("M40 124v-17a8 8 0 0 1 16 0v17Z",C.ink)+me(96,138)],
book:[C.sk,r(0,112,160,40,C.bk)+r(26,98,74,14,C.rd,3)+r(32,84,62,14,C.ml,3)+r(24,70,70,14,C.nv,3)+r(30,74,8,6,C.yl)+p("M100 82h38q0 30-19 30t-19-30Z",C.ml)+s("M138 88q12 0 8 10-3 6-12 5",C.ml,5)+o(119,83,17,4,C.bk)+steam(112,70,C.ml)],
bowl:[C.yl,o(80,130,54,7,C.or)+p("M22 78h116q-3 50-40 52H62Q25 128 22 78Z",C.ink)+o(80,78,58,15,C.ml)+o(80,79,50,11,C.rd)+s("M46 80q8-7 16 0t16 0 16 0 16 0",C.yl,4)+o(104,76,9,4,C.lf)+s("M96 72 138 24M106 72 146 30",C.br,5)+steam(48,58,C.rd)],
valley:[C.lg,p("M0 90 44 34l34 44 30-52 52 62v62H0Z",C.lf)+p("M0 108q50-26 86-8t74-8v60H0Z",C.dg)+p("M84 92q-26 18 4 30t-10 30h44q18-22-12-32t-14-28Z",C.sk)+me(48,136,1,C.ml)+o(120,132,10,6,C.gy)],
wall:[C.or,sun(34,40,17,C.rd)+p("M0 96q80-34 160-12v68H0Z",C.lf)+p("M0 88 160 74v44L0 128Z","#D9B98A")+rep(8,function(i){return r(i*21+2,77-i*1.8,13,16,"#D9B98A")})+s("M0 104 160 92M0 116 160 106","#B08C5C",2)+p("M66 122v-14a14 14 0 0 1 28 0v12Z",C.br)+me(126,80)],
pine:[C.cr,o(80,146,120,22,C.lg)+tree(30,136,1.35)+tree(128,138,1.5,C.dg)+tree(80,128,1)+me(104,144)],
temple:[C.lg,p("M0 100 56 28l36 40 22-24 46 58v50H0Z",C.dg)+r(0,124,160,28,"#E9D3AE")+r(40,88,80,36,C.rd)+r(66,96,28,28,C.ml)+r(50,96,8,28,C.ink)+r(102,96,8,28,C.ink)+roof(80,84,92,C.ink)+me(134,138)],
pizza:[C.rd,o(80,78,54,54,C.or)+o(80,78,45,45,C.yl)+p("M80 78 122 44 134 76Z",C.rd)+[[58,60],[92,50],[60,96],[96,102],[76,76]].map(function(t){return o(t[0],t[1],8,8,C.bk)}).join("")+[[76,56],[48,80],[80,104],[108,86]].map(function(t){return o(t[0],t[1],5,3,C.lf)}).join("")],
theater:[C.nv,r(0,126,160,26,"#2C4373")+r(24,42,112,84,C.cr)+p("M16 42h128l-10-16H26Z",C.bk)+r(36,52,88,24,C.rd,4)+rep(6,function(i){return o(44+i*14.4,64,4,4,C.yl)})+r(66,90,28,36,C.br)+r(34,88,22,26,C.sk)+r(104,88,22,26,C.sk)+me(120,140,1,C.ml)],
lotus:[C.sk,r(0,60,160,92,"#6FB0C4")+r(58,54,44,18,C.ml)+rep(4,function(i){return r(58+i*13.5,52,4,24,C.br)})+roof(80,46,52,C.ink)+[[26,96,22],[72,112,26],[126,100,24],[104,138,28],[34,136,24]].map(function(t){return o(t[0],t[1],t[2],t[2]*.34,C.lf)}).join("")+p("M66 108q-12-14 2-20 4-8 8 0 14 6 2 20Z","#F19BB0")+p("M118 97q-9-10 2-15 3-6 6 0 10 5 1 15Z","#F19BB0")],
lake:[C.cr,sun(80,62,20)+p("M0 74 40 40l30 30 38-36 52 42v14H0Z",C.lf)+r(0,86,160,66,C.sk)+[[80,96,30],[80,108,20],[80,120,26]].map(function(t){return r(t[0]-t[2],t[1],t[2]*2,5,C.or,2)}).join("")+p("M0 134q40-12 78 18H0Z",C.dg)+me(30,146,1,C.ml)],
wine:[C.br,o(80,120,78,96,C.bk)+o(80,128,58,78,C.ink)+[-60,-36,-12,12,36,60].map(function(a){return'<g transform="rotate('+a+' 80 120)">'+r(78,26,4,22,C.br)+'</g>'}).join("")+p("M62 142V98q0-8 6-12V66h10v20q6 4 6 12v44Z",C.dg)+r(62,106,22,18,C.ml)+p("M98 88h26q0 24-13 24T98 88Z",C.or)+r(109,110,4,26,C.ml)+r(100,136,22,5,C.ml,2)],
market:[C.lg,r(0,128,160,24,"#E9D3AE")+r(18,58,8,72,C.br)+r(134,58,8,72,C.br)+rep(6,function(i){return p("M"+(8+i*24)+" 30h24l"+(i<3?-2+i:i-3)+" 32q-12 10-24 0Z",i%2?C.ml:C.rd)})+r(26,100,108,30,C.bk,3)+rep(4,function(i){return o(42+i*26,98,11,9,[C.or,C.lf,C.rd,C.yl][i])})],
dolmen:[C.or,sun(124,46,16,C.rd)+p("M0 108q80-22 160 0v44H0Z",C.lf)+p("M24 104 34 74q42-18 80-4l14 30q-50 14-104 4Z",C.gy)+p("M24 104q54 10 104-4l2 8q-54 14-104 4Z","#5F6456")+me(140,132)],
hanok:[C.cr,r(0,118,160,34,"#E9D3AE")+r(26,78,108,42,C.ml)+r(26,78,108,5,C.br)+[26,60,94,128].map(function(x){return r(x,78,6,42,C.br)}).join("")+r(38,90,16,30,"#FFE3A0")+r(72,90,16,30,"#FFE3A0")+r(106,90,16,30,"#FFE3A0")+roof(80,74,124,C.ink)+p("M118 144q-8-18 2-22h12q10 4 2 22Z",C.br)+p("M138 146q-7-14 2-18h9q8 4 1 18Z",C.bk)+me(34,144)],
tea:[C.cr,sun(126,32,14)+p("M0 70q70-34 160 4v78H0Z",C.lg)+rep(6,function(i){return s("M-6 "+(84+i*13)+"q74-34 172 4",i%2?C.lf:C.dg,9)})+me(70,86,1,C.ink)],
pot:[C.rd,r(0,116,160,36,C.bk)+p("M46 74h58q16 40-8 44H54q-24-4-8-44Z",C.ml)+p("M50 72q25-20 50 0Z",C.ml)+o(75,57,5,5,C.ink)+s("M46 84Q22 78 20 62",C.ml,9)+s("M104 80q26-2 20 16-4 12-18 10",C.ml,7)+p("M118 100h28q0 18-14 18t-14-18Z",C.cr)+steam(16,48,C.cr)],
clam:[C.lg,tree(26,84,.9)+tree(60,80,.8,C.dg)+tree(134,82,.95)+r(0,82,160,70,C.sk)+p("M34 126q2-46 46-48 44 2 46 48-46 18-92 0Z",C.ink)+rep(5,function(i){return s("M80 126Q"+(56+i*12)+" 104 "+(48+i*16)+" "+(92-(i===2?8:i%4?5:0)),C.gy,2.5)})+s("M34 126q46 18 92 0",C.ml,4)],
sky:[C.sk,p("M0 60 48 44 64 152H0Z",C.dg)+p("M100 152q-6-34 60-46v46Z",C.lf)+p("M56 152q20-26 50 0Z",C.nv)+r(30,62,104,7,C.ml)+s("M46 62V46h84v16M60 62V46M74 62V46M88 62V46M102 62V46M116 62V46",C.ml,2.5)+s("M44 92 84 69",C.ml,4)+me(112,62)],
cairn:[C.lg,p("M0 84 60 30l44 46 24-20 32 32v64H0Z",C.dg)+r(0,126,160,26,C.lf)+[[46,1],[96,1.25],[132,.8]].map(function(t){return'<g transform="translate('+t[0]+' 132) scale('+t[1]+')">'+[[22,12],[19,11],[16,10],[12,9],[8,8]].map(function(q,i){return o(0,-6-i*14,q[0],q[1]*.75,i%2?"#B9BCAE":C.gy)}).join("")+'</g>'}).join("")+me(18,142,1,C.ml)],
burger:[C.yl,o(80,132,52,6,C.or)+p("M28 66q4-38 52-38t52 38Z",C.bk)+rep(5,function(i){return o(52+i*14,48-(i%2)*8,3.5,2.2,C.cr)})+p("M24 68h112l-8 10-14-5-14 7-16-7-16 7-16-7-14 6Z",C.lf)+r(28,80,104,16,C.br,8)+p("M30 94h100l-24 14-12-10Z",C.or)+p("M28 106h104q0 22-18 22H46q-18 0-18-22Z",C.bk)],
cliff:[C.cr,sun(30,40,14)+p("M70 82h90v70H58l10-30-8-16Z",C.gy)+p("M86 96l10 24-8 32h-14l6-28-6-18Z","#6F7362")+r(84,58,62,24,C.rd)+rep(4,function(i){return r(86+i*18,58,5,26,C.br)})+roof(115,54,72,C.ink)+p("M0 128q36-10 60 0t70 24H0Z",C.sk)+me(112,82,.8,C.ml)],
sea:[C.sk,sun(118,40,16,C.yl)+r(0,72,160,46,C.nv)+s("M8 86q10-7 20 0t20 0 20 0M88 98q10-7 20 0t20 0 20 0",C.sk,3.5)+p("M0 116q30-10 60 0t60 0 40-4v40H0Z",C.cr)+p("M34 72 54 72 50 62H36ZM44 60V34l18 24Z",C.ml)+me(112,140)],
bamboo:[C.lg,rep(7,function(i){var x=6+i*24;return r(x,-4,10,160,i%2?C.lf:C.dg)+[24,64,104].map(function(y){return r(x-1,y+i%3*10,12,3,C.lg)}).join("")})+p("M54 152q10-50 26-52t30 52Z",C.cr)+[[40,30],[92,22],[120,60],[24,80]].map(function(t){return p("M"+t[0]+" "+t[1]+"q16-10 28 2-16 6-28-2Z",C.dg)}).join("")+me(82,134)],
fish:[C.or,o(80,96,70,34,C.ml)+o(80,94,58,25,"#F2E3C2")+p("M30 94q24-26 66-20 18 4 28 12l16-10q-6 18 2 32l-20-12q-18 14-48 12-32-2-44-14Z",C.nv)+o(48,90,4,4,C.ml)+s("M66 82q8 12 0 24M80 80q8 14 0 28M94 82q7 12 0 24",C.sk,3)+sun(26,26,12,C.rd)],
cable:[C.cr,r(0,104,160,48,C.nv)+p("M0 112V66q30-6 40 46Z",C.lf)+p("M160 112V50q-34 6-46 62Z",C.dg)+s("M0 28 160 50",C.ink,3)+s("M84 40v18",C.ink,4)+r(56,56,56,40,C.rd,9)+r(63,63,42,18,C.ml,4)+me(84,82,.75)+r(56,82,56,14,C.rd,6)+s("M20 126q10-7 20 0t20 0M92 138q10-7 20 0t20 0",C.sk,3.5)],
stew:[C.nv,o(80,130,56,7,"#2C4373")+p("M24 78h112q0 46-34 52H58q-34-6-34-52Z",C.ink)+r(8,80,20,10,C.ink,5)+r(132,80,20,10,C.ink,5)+o(80,78,56,14,C.gy)+o(80,78,48,10,C.or)+o(62,75,14,7,C.ml)+o(96,78,12,6,C.rd)+o(62,75,8,3,C.gy)+steam(72,56,C.ml)],
octo:[C.sk,p("M44 84q-6-52 36-54 42 2 36 54Z",C.rd)+rep(5,function(i){return s("M"+(50+i*15)+" 82q"+(-8+i*4)+" 20 "+(-14+i*7)+" 30t"+(i<2?-6:i>2?6:0)+" 12",C.rd,9)})+o(68,62,4,5,C.ink)+o(92,62,4,5,C.ink)+p("M36 136q8-18 44-18t44 18q-6 8-44 8t-44-8Z",C.bk)+s("M58 128l6 8M76 126l6 9M94 127l6 8",C.cr,3)],
boat:[C.lg,tree(24,70,.75)+tree(56,66,.7,C.dg)+tree(94,68,.8)+tree(136,70,.75,C.dg)+r(0,66,160,86,C.sk)+p("M34 104h92l-14 20H48Z",C.br)+r(34,102,92,5,C.bk)+me(80,104,1.1)+s("M88 86 112 130",C.ink,3)+s("M10 136q10-7 20 0t20 0M108 142q10-7 20 0",C.ml,3)],
radio:[C.cr,o(80,134,60,6,"#E9D3AE")+s("M112 44 134 14",C.ink,4)+r(24,44,112,86,C.rd,12)+r(34,56,56,62,C.ml,6)+rep(5,function(i){return r(40,64+i*10,44,4,C.bk,2)})+r(98,58,28,16,C.yl,3)+s("M112 60v12",C.rd,2.5)+o(112,96,13,13,C.ink)+o(112,96,4,4,C.ml)+r(38,34,60,8,C.br,4)],
mask:[C.or,p("M46 26q34-18 68 0 10 62-34 108-44-46-34-108Z",C.br)+p("M54 34q26-12 52 0 6 50-26 84-32-34-26-84Z",C.bk)+p("M58 62q10-8 18 0-9 7-18 0ZM84 62q10-8 18 0-9 7-18 0Z",C.ink)+p("M76 58h8l5 28H71Z",C.br)+o(80,98,10,5,C.ink)+[60,70,80,90,100].map(function(x){return o(x,44,2.6,2.6,C.ml)}).join("")+s("M58 76l10 4M58 84l10 2M102 76l-10 4M102 84l-10 2",C.ml,2.5)],
red:[C.ml,rep(11,function(i){var x=4+i*15;return'<g transform="rotate('+[-9,6,-4,11,-7,3,-11,8,-3,9,-6][i]+' '+x+' 150)">'+r(x,-14,8,170,i%3?C.rd:C.bk)+'</g>'})+p("M56 152v-34a24 24 0 0 1 48 0v34Z",C.ink)+me(80,150,1.2,C.ml)],
dawn:[C.or,sun(80,66,28,C.rd)+p("M0 78q40-22 80-6t80-10v90H0Z",C.br)+r(14,84,58,46,C.ml)+r(88,84,58,46,C.ml)+rep(4,function(i){return r(12+i*15.5,78,15.5,14,i%2?C.ml:C.lf)+r(86+i*15.5,78,15.5,14,i%2?C.ml:C.rd)})+o(43,112,18,7,C.br)+o(43,109,15,5,C.yl)+o(117,112,18,7,C.br)+o(117,109,15,5,C.lg)+me(80,146,1,C.ml)],
bend:[C.lg,p("M0 0h160v152H0Z",C.dg)+p("M30-4q-24 60-2 104t60 40q44-2 48-50T132-4h-24q12 58 2 88t-30 30q-24 0-34-34T56-4Z",C.sk)+p("M62-4q-8 50 6 84 10 26 22 10 18-26 6-94Z",C.lf)+tree(78,62,.5,"#2F5A20")+tree(84,40,.45,"#2F5A20")+me(20,146,1,C.ml)],
rock:[C.cr,sun(36,38,14)+p("M50 152 56 44l14-22 12 26 2 104Z",C.gy)+p("M88 152 92 62l12-26 16 30 8 86Z","#6F7362")+p("M0 122q30-10 58 4v26H0ZM118 126q22-10 42 0v26h-42Z",C.lf)+tree(66,30,.32)+tree(108,44,.32,C.dg)+me(24,144)]};
window.HH_CARDART=A;
window.HH_DRAW={C:C,r:r,o:o,p:p,s:s,rep:rep,me:me,tree:tree,roof:roof,sun:sun,steam:steam};
window.HH_CARD=function(id,sub){var c=window.HH_CARDS[id];return'<span class="cart"><svg viewBox="0 0 160 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+r(-60,-60,280,280,A[c[0]][0])+A[c[0]][1]+'</svg></span><span class="cclue"><b>'+c[1]+'</b><b>'+c[2]+'</b><small>'+sub+'</small></span>'};
})();
