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
var ART={
 meal:function(){return base("#FFF3DC","#CDE8B4","#E9D3AE","#C8B08A")+house(650,"#FBF0DC","#5F9E3E","#FFE9A6")+shop(-90,MEAL,"국밥",ic(MEAL,250,424,96,"#A14B29"))+man(560,"#15170F")},
 stay:function(){return base("#FBE6D8","#E4FACF","#E9D3AE","#C8B08A")+house(-150,"#F6E6C6","#A14B29","#FFE9A6")+shop(420,CUP,"커피",ic(CUP,690,424,72,"#A14B29")+ic(CUP,752,424,72,"#A14B29")+ic(CUP,846,424,72,"#A14B29"))+man(300,"#15170F")},
 late:function(){var g="";[430,690].forEach(function(x){g+='<g class="glow"><polygon points="'+(x-52)+',212 '+(x+62)+',212 '+(x+190)+',606 '+(x-180)+',606" fill="#FFF1B8" opacity=".28"/><circle cx="'+(x+4)+'" cy="200" r="120" fill="#FFECA0" opacity=".34"/></g>'+ic(LAMP,x,352,500,"#23261C")});return base("#565A4B","#6A6F5C","#4A4D40","#3C3F33")+house(-60,"#6F7362","#3F4236","#FFE3A0")+g+man(300,"#FFFFFF")}};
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
 return{k:k,end:c[3],svg:'<svg viewBox="0 150 900 550" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+h+man(500,nt?"#fff":"#15170F")+'</svg>'}};
/* 일정의 해 지는 줄: 해가 산 너머로 반쯤 내려가고, 아래 땅 색이 그대로 밤 일정의 바탕이 된다 */
window.HH_DUSK=function(){return'<svg viewBox="0 0 780 232" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="dsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3DC"/><stop offset=".55" stop-color="#F6C39A"/><stop offset="1" stop-color="#E88B5C"/></linearGradient></defs><rect width="780" height="232" fill="url(#dsk)"/><circle cx="560" cy="150" r="62" fill="#E2572B"/><path d="M0 190C120 150 230 176 330 168S470 128 560 152s150 8 220-14V232H0Z" fill="#7C7F55"/><path d="M0 214C160 186 300 206 440 196s230-2 340-12V232H0Z" fill="#2F3229"/>'+ic(LAMP,700,140,132,"#23261C")+ic(WALK,628,166,72,"#15170F")+'</svg>'};
window.HH_ART=function(k){return'<svg viewBox="0 0 900 650" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'+ART[k]()+'</svg>'};
window.HH_MARK='<svg viewBox="5 3.500 18 21.500" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+MARK+'"/></svg>';
window.HH_WALK='<svg viewBox="40 14 154 220" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+WALK+'"/></svg>';
})();
