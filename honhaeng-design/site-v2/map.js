/* 지도. 카카오맵으로 그리고, 카카오가 열리지 않으면(등록하지 않은 주소, 끊긴 인터넷, 하루 사용량 초과) 오픈스트리트맵으로 그린다.
   번호는 방문 순서, 실선은 다녀온 길, 점선은 갈 순서다. 키는 config.js의 HH_KAKAO_KEY, 비워 두면 오픈스트리트맵만 쓴다 */
(function(){
var KEY=window.HH_KAKAO_KEY,M=window.HHMap={kind:"",load:load,draw:draw},waiting=null;
function add(tag,set){return new Promise(function(ok,no){var e=document.createElement(tag);Object.keys(set).forEach(function(k){e[k]=set[k]});e.onload=ok;e.onerror=function(){e.remove();no(new Error("map"))};document.head.appendChild(e)})}
function kakaoMap(){
 if(!KEY)return Promise.reject(new Error("no key"));
 return Promise.race([add("script",{src:"https://dapi.kakao.com/v2/maps/sdk.js?autoload=false&appkey="+KEY}).then(function(){return new Promise(function(ok){kakao.maps.load(ok)})}),new Promise(function(_,no){setTimeout(function(){no(new Error("slow"))},6000)})])}
function openMap(){return Promise.all([add("link",{rel:"stylesheet",href:"vendor/leaflet/leaflet.css"}),add("script",{src:"vendor/leaflet/leaflet.js"})])}
/* 처음 지도가 필요할 때 한 번만 받는다. 둘 다 못 받으면 다음에 지도가 필요할 때 다시 해 본다 */
function load(go){
 waiting=waiting||kakaoMap().then(function(){M.kind="kakao"},function(){return openMap().then(function(){M.kind="open"})}).catch(function(){waiting=null});
 waiting.then(function(){if(M.kind)go()})}
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function face(p){return"<i>"+(p.s==="done"?"✓":esc(p.n))+"</i>"}
/* free: 움직일 수 있는 지도. pick(장소)이 참을 돌려주면 이름표를 띄우지 않는다.
   돌려주는 것: fit 모두 보이게, go(순서) 그곳으로 가서 이름 보이기, remove 치우기 */
function draw(box,pts,free,pick){return(M.kind==="kakao"?drawKakao:drawOpen)(box,pts,free,pick||function(){})}
function lastDone(pts){var n=-1;pts.forEach(function(p,i){if(p.s==="done")n=i});return n}
function drawKakao(box,pts,free,pick){
 var K=kakao.maps,at=pts.map(function(p){return new K.LatLng(p.lat,p.lng)}),last=lastDone(pts),tip=null;
 if(!free)box.classList.add("still");
 /* scrollwheel은 휴대폰의 두 손가락 확대까지 함께 끈다. 그래서 손가락으로 쓰는 기기에서만 켠다 */
 var m=new K.Map(box,{center:at[0],level:5,draggable:free,scrollwheel:free&&matchMedia("(pointer:coarse)").matches,disableDoubleClickZoom:!free,keyboardShortcuts:false});
 if(free)m.addControl(new K.ZoomControl(),K.ControlPosition.LEFT);
 var line=function(path,w,style){new K.Polyline({map:m,path:path,strokeWeight:w,strokeColor:"#161616",strokeOpacity:1,strokeStyle:style})};
 if(last>0)line(at.slice(0,last+1),4,"solid");
 if(at.length>1&&last<at.length-1)line(at.slice(Math.max(0,last)),3,"shortdot");
 var name=function(i){if(tip)tip.setMap(null);tip=new K.CustomOverlay({map:m,position:at[i],content:'<div class="hname">'+esc(pts[i].name)+'</div>',xAnchor:.5,yAnchor:1,zIndex:900})};
 pts.forEach(function(p,i){var e=document.createElement("div");e.className="hpin "+p.s;e.innerHTML=face(p);
  if(free)e.addEventListener("click",function(){if(!pick(p))name(i)});
  new K.CustomOverlay({map:m,position:at[i],content:e,clickable:true,xAnchor:.5,yAnchor:.5,zIndex:p.s==="next"?500:pts.length-i})});
 if(free)K.event.addListener(m,"click",function(){if(tip){tip.setMap(null);tip=null}});
 var fit=function(){m.relayout();if(at.length<2){m.setLevel(4);m.setCenter(at[0]);return}
  var b=new K.LatLngBounds();at.forEach(function(a){b.extend(a)});m.setBounds(b,34,34,34,34);if(m.getLevel()<3)m.setLevel(3)};
 fit();
 return{fit:fit,go:function(i){m.setLevel(3);m.setCenter(at[i]);name(i)},remove:function(){box.remove()}}}
function drawOpen(box,pts,free,pick){
 var m=L.map(box,{zoomControl:free,dragging:free,touchZoom:free,doubleClickZoom:free,boxZoom:false,keyboard:free,scrollWheelZoom:false,zoomSnap:.5});
 m.attributionControl.setPrefix(false);
 L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>'}).addTo(m);
 var at=pts.map(function(p){return[p.lat,p.lng]}),last=lastDone(pts);
 if(last>0)L.polyline(at.slice(0,last+1),{color:"#161616",weight:4}).addTo(m);
 if(at.length>1)L.polyline(at.slice(Math.max(0,last)),{color:"#161616",weight:3,dashArray:"2 8",lineCap:"round"}).addTo(m);
 var pins=[],name=function(i){pins[i].bindPopup(esc(pts[i].name),{closeButton:false,offset:[0,-8]}).openPopup()};
 pts.forEach(function(p,i){pins.push(L.marker(at[i],{keyboard:false,zIndexOffset:p.s==="next"?500:-i,icon:L.divIcon({className:"hpin "+p.s,html:face(p),iconSize:[30,30]})}).addTo(m).on("click",function(){if(free&&!pick(p))name(i)}))});
 var fit=function(){m.invalidateSize({pan:false,animate:false});if(at.length>1)m.fitBounds(at,{padding:[34,34],maxZoom:16,animate:false});else m.setView(at[0],15,{animate:false})};
 fit();
 return{fit:fit,go:function(i){m.setView(at[i],16);name(i)},remove:function(){m.remove()}}}
})();
