/* 소개영상(output/honhaeng-motion)의 골목, 가게, 걷는 사람을 화면용 그림으로 옮긴 것 */
(function(){
var WALK="M132 20 150 24 160 36 158 51 146 61 130 57 121 43 124 29ZM121 61 145 63 160 79 166 101 185 112 180 126 153 119 143 101 136 132 154 151 173 190 155 200 135 169 116 155 102 185 78 216 61 205 82 171 96 128 104 91 91 103 85 128 70 124 75 94 96 71ZM149 193 170 184 184 192 190 202 171 211 157 207ZM60 201 79 211 76 222 60 230 46 221Z",
 MEAL="M32 117 217 113 211 145 198 170 178 188 70 190 48 173 38 148ZM51 132 57 151 72 170 82 175 168 174 184 164 195 144 197 129ZM79 188 177 187 183 198 74 199ZM131 40 190 111 180 119 121 48ZM152 31 207 104 197 111 142 39ZM76 58 83 48 90 58 86 69 78 79 79 91 68 94 66 78 72 67ZM101 48 108 41 115 50 111 60 104 69 105 81 94 83 93 67 99 57Z",
 CUP="M48 92 178 88 170 160 150 184 76 186 56 162ZM172 104 206 103 210 132 190 152 170 150 174 137 186 136 195 126 192 116 172 118ZM40 198 188 194 184 207 46 209ZM92 72 86 58 97 44 106 50 98 60 104 71ZM124 70 118 56 129 41 138 47 130 58 136 69Z",
 LAMP="M118 232 122 62 134 61 138 231ZM98 231 158 229 162 241 95 242ZM88 66 100 34 156 31 170 63ZM97 70 161 68 150 96 109 98Z",
 MARK="M7.0,5.8 L8.1,4.9 L10.4,5.2 L13.3,4.6 L16.1,4.7 L19.2,4.3 L20.4,5.3 L19.6,8.0 L16.6,8.4 L14.0,8.2 L10.8,8.9 L8.0,8.5Z M12.3,9.8 L15.4,9.6 L18.6,10.6 L20.6,12.8 L21.6,15.9 L20.9,19.3 L19.3,21.6 L16.2,23.6 L13.2,23.8 L9.8,22.7 L7.6,20.5 L6.4,17.5 L7.0,14.2 L8.8,11.7Z M13.1,13.7 L11.5,14.3 L10.6,15.7 L10.4,17.3 L11.1,18.8 L12.4,19.8 L14.3,20.0 L15.9,19.4 L17.0,18.2 L17.2,16.5 L16.5,15.0 L15.1,13.9Z";
function ic(d,x,y,s,c,k){return'<path'+(k?' class="'+k+'"':'')+' fill="'+c+'" fill-rule="evenodd" d="'+d+'" transform="translate('+(x-s/2)+' '+(y-s/2)+') scale('+s/256+')"/>'}
function r(x,y,w,h,c,q){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+(q||0)+'" fill="'+c+'"/>'}
function pg(p,c){return'<polygon points="'+p+'" fill="'+c+'"/>'}
function man(x,c){return'<g class="man">'+ic(WALK,x,474,250,c)+'</g>'}
function base(sky,hill,road,edge){return r(0,0,900,700,sky)+'<ellipse cx="700" cy="470" rx="620" ry="250" fill="'+hill+'"/>'+r(0,560,900,140,road)+r(0,606,900,94,edge)}
function house(x,wall,roof,win){return pg(x+",262 "+(x+300)+",266 "+(x+296)+",562 "+(x+4)+",562",wall)+pg((x-34)+",268 "+(x+144)+",142 "+(x+334)+",270",roof)+r(x+46,330,88,96,win,8)+r(x+176,330,88,96,win,8)}
/* 가게: 간판, 줄무늬 차양, 문, 창 */
function shop(x,icon,name,inside){var h="",i;h+=pg(x+",162 "+(x+520)+",156 "+(x+517)+",562 "+(x+3)+",562","#F6E9D3")+r(x+26,184,468,78,"#A14B29",14)+ic(icon,x+78,222,72,"#FFF3E2")+'<text x="'+(x+124)+'" y="239" font-size="46" font-weight="800" letter-spacing="-1.500" fill="#FFF3E2">'+name+'</text>'+r(x+40,312,130,250,"#FFE3A0",8)+r(x+196,312,290,196,"#FFE3A0",8)+r(x+196,458,290,18,"#7F3717")+inside;
 for(i=0;i<9;i++)h+=pg((x-14+i*61)+",272 "+(x+47+i*61)+",272 "+(x+44+i*63.500)+",332 "+(x-22+i*63.500)+",332",i%2?"#FFF7EA":"#E2572B");return h}
/* 여행 중: 시각(하늘과 빛)과 갈 곳(가게, 나무, 집)으로 정해지는 한 장면. now 분, sun 해 지는 분 */
var PINE="M122 214 119 168 136 167 139 215ZM60 172 92 128 78 127 108 86 96 84 129 28 160 82 149 85 181 126 166 128 199 170 131 176Z";
var SKY={am:["#FFF3DC","#CDE8B4","#E9D3AE","#C8B08A"],noon:["#FBE8B8","#B9DFA0","#E9D3AE","#C8B08A"],pm:["#FBDCC6","#C3D79A","#DFC198","#B99A70"],dusk:["#F2A77C","#8E9A63","#9A7F5C","#6E5A42"],night:["#565A4B","#6A6F5C","#4A4D40","#3C3F33"]};
window.HH_NOW=function(cat,now,sun){var k=now>=sun?"night":sun-now<=60?"dusk":now<660?"am":now<840?"noon":"pm",c=SKY[k],nt=k==="night",h=base(c[0],c[1],c[2],c[3]),x=nt?0:{am:760,noon:640,pm:690,dusk:650}[k],y={am:250,noon:110,pm:200,dusk:330}[k];
 var ball=nt?'<circle cx="760" cy="130" r="38" fill="#F6E9C4"/>':'<circle cx="'+x+'" cy="'+y+'" r="'+(k==="dusk"?74:46)+'" fill="'+(k==="dusk"?"#E2572B":"#F7B34C")+'"/>';h=h.replace("<ellipse",ball+"<ellipse");
 var food=/음식점|간식|시장/.test(cat),cup=/카페|책방/.test(cat);
 if(food||cup)h+=shop(-90,food?MEAL:CUP,food?"밥집":cat==="책방"?"책방":"커피",ic(food?MEAL:CUP,250,424,96,"#A14B29"))+house(660,nt?"#6F7362":"#FBF0DC",nt?"#3F4236":"#5F9E3E","#FFE3A0");
 else if(/산책|유적|레저|축제/.test(cat))h+=[[70,560],[250,430],[720,470],[850,600]].map(function(t){return ic(PINE,t[0],574-t[1]*.42,t[1],nt?"#2C3024":k==="dusk"?"#4F5A34":"#5F9E3E")}).join("");
 else h+=house(40,nt?"#6F7362":"#F6E6C6",nt?"#3F4236":"#A14B29","#FFE3A0")+house(640,nt?"#6F7362":"#FBF0DC",nt?"#3F4236":"#5F9E3E","#FFE3A0");
 if(nt)h+=[735].map(function(x){return'<circle cx="'+(x+4)+'" cy="200" r="120" fill="#FFECA0" opacity=".34"/><polygon points="'+(x-52)+',212 '+(x+62)+',212 '+(x+190)+',606 '+(x-180)+',606" fill="#FFF1B8" opacity=".28"/>'+ic(LAMP,x,352,500,"#23261C")}).join("");
 return{k:k,sky:c[0],end:c[3],svg:'<svg viewBox="0 150 900 550" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+h+man(500,nt?"#fff":"#15170F")+'</svg>'}};
/* 일정의 해 지는 줄: 해가 산 너머로 반쯤 내려가고, 아래 땅 색이 그대로 밤 일정의 바탕이 된다 */
window.HH_DUSK=function(){return'<svg viewBox="0 0 780 232" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="dsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3DC"/><stop offset=".55" stop-color="#F6C39A"/><stop offset="1" stop-color="#E88B5C"/></linearGradient></defs><rect width="780" height="232" fill="url(#dsk)"/><circle cx="560" cy="150" r="62" fill="#E2572B"/><path d="M0 190C120 150 230 176 330 168S470 128 560 152s150 8 220-14V232H0Z" fill="#7C7F55"/><path d="M0 214C160 186 300 206 440 196s230-2 340-12V232H0Z" fill="#2F3229"/>'+ic(LAMP,700,140,132,"#23261C")+ic(WALK,628,166,72,"#15170F")+'</svg>'};
window.HH_ART=function(){return HH_NOW("음식점",720,1080).svg};
window.HH_SIGN=function(k){var b={meal:"26 24 200 184",stay:"30 34 188 182",late:"78 22 102 226"}[k];return'<svg viewBox="'+b+'" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+{meal:MEAL,stay:CUP,late:LAMP}[k]+'"/></svg>'};
/* 기차 할인 배너: 오른쪽으로 달리는 기차. 창가에 한 사람만 앉아 있다 */
window.HH_TRAIN=function(ph){var i,h=r(0,-300,1200,540,"#FBE8B8")+'<circle cx="1010" cy="70" r="34" fill="#F7B34C"/><path d="M380 190C520 96 660 150 780 120S1040 70 1200 128V240H380Z" fill="#B9DFA0"/><path d="M0 214C260 176 460 196 700 186S1040 172 1200 190V240H0Z" fill="#5F9E3E"/>'+r(0,214,1200,26,"#7F3717");
 for(i=0;i<41;i++)h+=r(i*30,218,14,6,"#C8B08A",2);
 h+='<g class="trn">';[[478,226],[712,226]].forEach(function(c,n){h+=r(c[0],122,c[1],78,"#FFF7EA",10)+r(c[0],172,c[1],12,"#E2572B");for(i=0;i<5;i++)h+=r(c[0]+14+i*41,136,32,26,"#23261C",5)});
 h+='<path d="M946 122h112c52 0 88 34 98 62 4 10-2 16-12 16H946Z" fill="#FFF7EA"/><path d="M946 172h204c4 5 6 9 6 12H946Z" fill="#E2572B"/><path d="M1062 136h12c26 4 42 18 50 28h-62Z" fill="#23261C"/>'+r(962,136,38,26,"#BCFD93",5)+'<circle cx="981" cy="146" r="6.500" fill="#23261C"/><path d="M969 162c0-8 5-11 12-11s12 3 12 11Z" fill="#23261C"/>'+r(1010,136,38,26,"#23261C",5);
 [510,560,640,690,744,794,874,920,980,1030,1100].forEach(function(x){h+='<circle cx="'+x+'" cy="203" r="10" fill="#23261C"/>'});
 return '<svg viewBox="'+(ph?'712 -160 460 400':'0 0 1200 240')+'" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">'+h+'</g></svg>'};
/* 시험용 광고: 하루에 들고 다닐 것들이 배낭 하나로 들어간다 */
window.HH_BAG=function(ph){var h=r(0,-400,1200,700,"#FFD25E")+'<circle cx="890" cy="160" r="190" fill="#FFE08E"/><ellipse cx="890" cy="272" rx="150" ry="13" fill="#D9A62E"/>';
 h+='<path d="M838 96c0-40 22-58 52-58s52 18 52 58" fill="none" stroke="#7F3717" stroke-width="13"/><path d="M792 132c0-38 30-54 98-54s98 16 98 54v116c0 16-10 24-26 24H818c-16 0-26-8-26-24Z" fill="#E2572B"/><path d="M792 142c0-44 32-64 98-64s98 20 98 64v10H792Z" fill="#A14B29"/>'+r(878,140,24,30,"#FFF3E2",6)+'<path d="M816 190h148v58c0 8-4 12-12 12H828c-8 0-12-4-12-12Z" fill="#C9461F"/>'+r(836,202,108,6,"#FFD25E",3);
 h+='<g transform="rotate(-12 690 130)">'+r(664,92,52,72,"#5F9E3E",5)+r(672,92,5,72,"#3F7328")+r(686,108,22,5,"#FFF7EA",2)+'</g>';
 h+='<g transform="rotate(10 720 232)">'+r(702,196,30,66,"#8CC4D6",9)+r(709,184,16,13,"#23261C",3)+r(702,220,30,16,"#FFF7EA")+'</g>';
 h+='<g transform="rotate(14 1070 120)">'+r(1048,84,42,74,"#23261C",9)+r(1062,95,14,7,"#BCFD93",3)+'</g>';
 h+='<path d="M1040 236l98-36 8 20-98 36Z" fill="#3E5C9A"/><path d="M1142 209l20-8" stroke="#23261C" stroke-width="7" stroke-linecap="round"/>';
 h+='<g fill="none" stroke="#7F3717" stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round"><path d="M728 118c20-12 40-12 58 0M748 226c14-6 24-8 34-8M1040 112c-16-10-30-8-44 4M1032 238c-14-6-24-8-34-6"/></g>';
 return '<svg viewBox="'+(ph?'645 -270 510 570':'0 0 1200 300')+'" preserveAspectRatio="'+(ph?'xMidYMax':'xMaxYMid')+' slice" aria-hidden="true">'+h+'</svg>'};
/* PC 시간표에서 해가 지는 띠 */
window.HH_SUNBAND='<svg viewBox="0 0 320 26" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sbd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E88B5C"/><stop offset="1" stop-color="#2F3229"/></linearGradient></defs><rect width="320" height="26" fill="url(#sbd)"/></svg>';
/* 탐색 중간 광고의 그림 */
window.HH_ADART={
 umb:'<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="-400" y="-400" width="1000" height="1000" fill="#C9E5EE"/><g transform="rotate(14 100 80)"><path d="M100 22v106c0 16-22 16-22 0" fill="none" stroke="#23261C" stroke-width="6" stroke-linecap="round"/><path d="M28 84a72 62 0 0 1 144 0c-8-9-28-9-36 0-8-9-28-9-36 0-8-9-28-9-36 0-8-9-28-9-36 0Z" fill="#E2572B"/><path d="M64 84c0-30 14-52 36-62 22 10 36 32 36 62-8-9-28-9-36 0-8-9-28-9-36 0Z" fill="#C9461F"/></g><g stroke="#3E5C9A" stroke-width="5" stroke-linecap="round"><path d="M20 22l-5 14M54 8l-5 14M182 30l-5 14M186 92l-5 14M14 104l-5 14"/></g></svg>',
 cup:'<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="-400" y="-400" width="1000" height="1000" fill="#D7E8C4"/><ellipse cx="104" cy="150" rx="74" ry="7" fill="#A9C78C"/><rect x="52" y="34" width="50" height="114" rx="12" fill="#3E5C9A"/><rect x="58" y="14" width="38" height="24" rx="7" fill="#23261C"/><rect x="52" y="78" width="50" height="26" fill="#FFF7EA"/><path d="M122 108h42v24c0 10-7 16-16 16h-10c-9 0-16-6-16-16Z" fill="#E2572B"/><path d="M164 114h6c12 0 12 20 0 20h-7" fill="none" stroke="#E2572B" stroke-width="6"/><path d="M134 96c-6-8 6-12 0-20M150 96c-6-8 6-12 0-20" fill="none" stroke="#23261C" stroke-width="4" stroke-linecap="round"/></svg>',
 bag:'<svg viewBox="710 10 360 288" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x="0" y="-600" width="2000" height="1600" fill="#FFD25E"/><ellipse cx="890" cy="272" rx="112" ry="9" fill="#D9A62E"/><path d="M838 96c0-40 22-58 52-58s52 18 52 58" fill="none" stroke="#7F3717" stroke-width="13"/><path d="M792 132c0-38 30-54 98-54s98 16 98 54v116c0 16-10 24-26 24H818c-16 0-26-8-26-24Z" fill="#E2572B"/><path d="M792 142c0-44 32-64 98-64s98 20 98 64v10H792Z" fill="#A14B29"/><rect x="878" y="140" width="24" height="30" rx="6" fill="#FFF3E2"/><path d="M816 190h148v58c0 8-4 12-12 12H828c-8 0-12-4-12-12Z" fill="#C9461F"/></svg>'};
window.HH_MARK='<svg viewBox="5 3.500 18 21.500" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+MARK+'"/></svg>';
window.HH_WALK='<svg viewBox="40 14 154 220" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+WALK+'"/></svg>';
})();
/* 여행 중 '다녀옴' 도장: 빨간 인주로 찍은 자국. 날짜를 주면 큰 도장, 없으면 목록용 작은 도장 */
window.HH_STAMPN=0;
window.HH_STAMP=function(date){var n=++window.HH_STAMPN,c="#C9241C",big=!!date;
 return'<svg class="dstamp'+(big?' big':'')+'" viewBox="0 0 120 120" aria-hidden="true"><defs>'
 +'<filter id="ink'+n+'" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="7" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="'+(big?3.2:2)+'" result="d"/>'
 +'<feTurbulence type="fractalNoise" baseFrequency="'+(big?'.55':'.3')+'" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 '+(big?'5.9':'6.6')+'" result="h"/><feComposite in="d" in2="h" operator="in"/></filter></defs>'
 +'<g filter="url(#ink'+n+')" fill="none" stroke="'+c+'"><circle cx="60" cy="60" r="53" stroke-width="'+(big?6:7)+'"/>'
 +(big?'<circle cx="60" cy="60" r="45.500" stroke-width="1.8"/><path d="M27 42h66M27 78h66" stroke-width="2"/>':'')
 +'<g fill="'+c+'" stroke="none" text-anchor="middle" font-family="Pretendard,sans-serif" font-weight="800">'
 +(big?'<text x="60" y="34" font-size="12.500" letter-spacing="2">혼행</text><text x="60" y="70" font-size="28" letter-spacing="-.5">다녀옴</text><text x="60" y="94" font-size="13">'+date+'</text>':'<text x="60" y="72" font-size="34" letter-spacing="-1.500">다녀옴</text>')
 +'</g></g></svg>'};
