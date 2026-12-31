/* 로그인과 계정 저장. 기기에 먼저 저장하고(index.html의 save), 로그인한 사람만 같은 내용을 계정에 맞춘다.
   켜고 끄기는 config.js의 HH_LOGIN: false 끔, "test" 주소 뒤에 ?login=1을 붙여 연 기기에서만, true 모두에게.
   후기는 아직 계정에 저장하지 않는다. 근거: docs/261231_혼행_로그인_기획안 */
(function(){
var DB=window.HH_DB,TERMS="261231",AUTH="honhaeng-auth",TEST="honhaeng-login-test",LATER="honhaeng-login-later",BACK="honhaeng-login-back",TRIAL="시험용 여행",BLANK="내 여행";
var ls=box0("localStorage"),ss=box0("sessionStorage");
function box0(n){var f=function(k){return function(a,b){try{return window[n][k](a,b)}catch(e){return null}}};return{get:f("getItem"),set:f("setItem"),del:f("removeItem")}}

/* 구글에서 돌아온 주소의 한 번 쓰는 번호는 읽자마자 지운다. 방문 분석(consent.js)보다 먼저 돌아야 주소가 기록되지 않는다 */
var q=new URLSearchParams(location.search);
if(q.get("login")==="1")ls.set(TEST,"1");if(q.get("login")==="0")ls.del(TEST);
var on=!!DB&&(window.HH_LOGIN===true||window.HH_LOGIN==="test"&&ls.get(TEST)==="1");
var back=null,code="",failed=false;
if(on){
 try{back=JSON.parse(ss.get(BACK))}catch(e){}
 ss.del(BACK);code=q.get("code")||"";failed=!code&&(q.has("error")||/[#&]error=/.test(location.hash));
 var had=q.has("login")||code||failed;["login","code","state","error","error_code","error_description","sb_flow_id"].forEach(function(k){q.delete(k)});
 if(had)history.replaceState(history.state,"",location.pathname+(String(q)?"?"+q:"")+(/[#&]error=|[#&]sb(=|$)/.test(location.hash)?"":location.hash))}

/* st: out 로그인 전, wait 확인 중, join 가입 확인 전, in 로그인함, lapsed 풀림.
   meta: 이 기기와 계정을 마지막으로 맞춘 모습. 무엇이 어느 쪽에서 바뀌었는지 이것과 견줘 안다. 기기 기록과 한 덩어리로 저장한다 */
var api,sb=null,user=null,prof=null,st="out",pend=false,frozen=false,busy=null,again=false,timer=0,retry=0,tried="",seenNudge=false,saving=false,hold=false;
var H=window.HHLogin={on:on,meta:null,tag:tag,boot:boot,changed:changed,line:line,nudge:nudge,wipe:wipe,inside:function(){return on&&st==="in"},outside:function(){return on&&(st==="out"||st==="lapsed")}};

/* ── 여행을 저장소 모양으로, 저장소 모양을 여행으로 ── */
function uuid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();var b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;var h=Array.prototype.map.call(b,function(x){return("0"+x.toString(16)).slice(-2)}).join("");return h.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/,"$1-$2-$3-$4-$5")}
function tag(trips){trips.forEach(function(t){if(!t.id)t.id=uuid()})}
function cut(s,n){return Array.from(String(s)).slice(0,n).join("")}
function num(v,max){return Math.max(0,Math.min(max,Math.round(+v||0)))}
/* 정해진 칸 말고 화면이 붙여 둔 값은 그대로 모은다. 빈 값은 버린다 */
function rest(o,skip){var r={};Object.keys(o).forEach(function(k){var v=o[k];if(skip.indexOf(k)>=0||v===undefined||v===null||v===""||v===false)return;r[k]=typeof v==="string"?cut(v,500):v});return r}
/* 이름 순서를 맞춘 글. 같은 내용이면 언제나 같은 글이 나온다 */
function canon(v){return JSON.stringify(v,function(k,x){if(!x||typeof x!=="object"||Array.isArray(x))return x;var r={};Object.keys(x).sort().forEach(function(n){r[n]=x[n]});return r})}
function pack(t){
 var days=Math.max(1,Math.min(3,Math.max.apply(null,t.alts.map(function(a){return a.days.length}))));
 return{id:t.id,name:cut(t.name||"",40).trim()||BLANK,date:/^\d{4}-\d\d-\d\d$/.test(t.date||"")?t.date:null,days:days,plan:"ABC".charAt(t.cur)||"A",extra:rest(t,["id","name","date","cur","alts"]),
  plans:t.alts.slice(0,3).map(function(a,i){var l=[];
   a.days.slice(0,3).forEach(function(d,n){d.forEach(function(e){l.push({day:n+1,start:num(e.t,1440),len:num(e.d,1440),kind:/^(move|stay|memo)$/.test(e.x)?e.x:"place",place:e.id||null,name:cut(e.name||"",200),details:rest(e,["name","t","d","x"])})})});
   l.sort(function(a,b){return a.day-b.day||a.start-b.start||(String(a.details.k)<String(b.details.k)?-1:1)});
   return{slot:"ABC".charAt(i),extra:rest(a,["days"]),items:l}})}}
function unpack(r){
 var alts=r.plans.slice().sort(function(a,b){return a.slot<b.slot?-1:1}).map(function(p){
  var days=[];for(var i=0;i<r.day_count;i++)days.push([]);
  p.plan_items.slice().sort(function(a,b){return a.start_min-b.start_min}).forEach(function(i){
   var e=Object.assign({memo:""},i.details,{name:i.custom_name||"",t:i.start_min,d:i.duration_min}),id=i.place_id||e.id;
   if(i.kind!=="place")e.x=i.kind;delete e.id;if(id&&api.has(id))e.id=id;else if(i.kind==="place")e.other=true;
   e.k=api.key(e.k);if(days[i.day_no-1])days[i.day_no-1].push(e)});
  return Object.assign({days:days},p.extra)});
 if(!alts.length)alts=[{days:[[]]}];
 return Object.assign({},r.extra,{id:r.id,name:r.name,date:r.start_date||"",cur:Math.max(0,Math.min(alts.length-1,"ABC".indexOf(r.selected_plan))),alts:alts})}
function blank(t){return t.name===BLANK&&!t.date&&t.alts.length===1&&!t.alts[0].days.some(function(d){return d.length})}
function mine(){return api.trips().filter(function(t){return t.name!==TRIAL&&(!blank(t)||H.meta&&H.meta.trips[t.id])})}
function dirty(){var m=H.meta;if(!m)return false;var l=mine(),ids=l.map(function(t){return t.id}),s=api.saved();
 return l.some(function(t){var b=m.trips[t.id];return!b||b.body!==canon(pack(t))})||Object.keys(m.trips).some(function(id){return ids.indexOf(id)<0})||s.some(function(id){return m.saved.indexOf(id)<0&&!m.skip[id]})||m.saved.some(function(id){return s.indexOf(id)<0})}
function sig(){return canon([mine().map(pack),api.saved()])}

/* ── 시작과 로그인 ── */
function boot(a){
 api=a;if(!on)return;
 if(back)api.back(back);
 addEventListener("online",function(){sync()});
 document.addEventListener("visibilitychange",function(){if(!document.hidden)sync()});
 addEventListener("pageshow",function(e){if(e.persisted)closeAll()});
 /* 다른 탭에서 로그인하거나 로그아웃하면 이 탭도 새로 연다. 옛 기록으로 덮어쓰지 않게 먼저 저장을 멈춘다 */
 addEventListener("storage",function(e){if(e.key!==api.KEY||frozen)return;var v=null;try{v=JSON.parse(e.newValue)}catch(x){}
  if((v&&v.sync&&v.sync.uid||null)!==(H.meta&&H.meta.uid||null)){freeze();location.reload()}});
 document.addEventListener("click",function(e){var b=e.target.closest("[data-login]");if(b)act(b.dataset.login)});
 /* PC에서는 로그인 화면 위로 사이트 메뉴가 보인다. 메뉴를 누르면 로그인 화면을 닫고 그리로 간다 */
 document.addEventListener("click",function(e){if(e.target.closest("#app>.top")&&!e.target.closest("[data-login]"))closeAll()},true);
 document.getElementById("q").addEventListener("focus",closeAll);
 addEventListener("resize",under);
 addEventListener("keydown",function(e){if(e.key!=="Escape")return;var l=layers(),m=l[l.length-1],all=document.querySelectorAll(".shade.dyn");if(!m||all[all.length-1]!==m)return;var b=m.querySelector('[data-v="back"],[data-v="no"]');if(b&&!b.disabled)b.click()});
 if(code||ls.get(AUTH))start();else{if(H.meta)st="lapsed";if(failed)api.toast("로그인하지 못했어요. 다시 시도해 주세요");api.render()}}
function freeze(){frozen=true;clearTimeout(timer);clearTimeout(retry);api.freeze()}
function track(n,v){if(api)api.track(n,v)}
var loading=null;
function lib(){
 if(sb)return Promise.resolve();
 return loading=loading||new Promise(function(ok,no){var s=document.createElement("script");s.src="vendor/supabase/supabase.js";s.onload=ok;s.onerror=function(){loading=null;s.remove();no(new Error("lib"))};document.head.appendChild(s)}).then(function(){
  sb=supabase.createClient(DB.url,DB.key,{auth:{flowType:"pkce",detectSessionInUrl:false,storageKey:AUTH},db:{retry:false,timeout:15000}})})}
function ok(r){if(r.error)throw r.error;return r.data}
function start(){
 st="wait";api.render();
 lib().then(function(){if(!code)return;var c=code;code="";return sb.auth.exchangeCodeForSession(c).then(function(r){if(r.error)api.toast("로그인하지 못했어요. 다시 시도해 주세요");else track("login",{method:"Google"})})})
  .then(function(){return sb.auth.getSession()}).then(function(r){
   if(r.data.session)return enter(r.data.session.user);
   if(ls.get(AUTH))throw new Error("offline");
   st=H.meta?"lapsed":"out";api.render()})
  .catch(function(){if(user||ls.get(AUTH))return later();
   st=H.meta?"lapsed":"out";api.toast("로그인하지 못했어요. 다시 시도해 주세요");api.render()})}
/* 인터넷이 끊겼거나 저장소가 답하지 않을 때. 기기에는 계속 저장되고 있으니 조금 뒤 다시 한다 */
function later(){if(frozen)return;st="in";pend=true;api.render();clearTimeout(retry);retry=setTimeout(function(){sync()},30000)}
function enter(u){
 user=u;prof=null;return sb.from("profiles").select("id,age_confirmed_at,terms_agreed_at").eq("id",u.id).then(ok).then(function(l){
  if(!l.length)return gone();prof=l[0];
  if(!prof.age_confirmed_at||!prof.terms_agreed_at){st="join";api.render();joinPage();return}
  return ready()})}
function gone(){api.toast("계정을 찾을 수 없어요. 다시 로그인해 주세요");if(H.meta)H.meta.gone=true;api.save();return quit()}
/* 지금 로그인한 사람과 이 기기에 맞춰 둔 계정이 같은지. 확인되기 전에는 계정에 올리거나 지우지 않는다 */
function sure(){return!!(user&&prof&&H.meta&&H.meta.uid===user.id)}
/* 로그인만 푼다. 기기의 여행은 그대로 둔다 */
function quit(){
 user=prof=null;pend=false;st=H.meta?"lapsed":"out";
 if(!sb){forget();api.render();return Promise.resolve()}
 return Promise.race([sb.auth.signOut({scope:"local"}).catch(function(){}),new Promise(function(r){setTimeout(r,3000)})]).then(function(){forget();api.render()})}
function forget(){try{Object.keys(localStorage).filter(function(k){return k.indexOf(AUTH)===0&&k!==TEST}).forEach(ls.del)}catch(e){}}
function ready(){
 var m=H.meta;
 if(m&&m.uid!==user.id){
  var fresh=function(){api.set([],[]);H.meta=null;return ready()};
  if(!dirty()&&!m.gone)return fresh();
  st="join";api.render();
  return box("이 기기에 다른 계정의 여행이 있어요","<p class=\"small\">계정에 저장되어 있지 않은 내용이 있어요. 계속하면 이 기기에서 지워져요.</p>",[["no","로그인 취소",1],["yes","지우고 계속"]],function(v){if(v==="yes")fresh();else quit()})}
 if(!m)H.meta={uid:user.id,trips:{},saved:[],skip:{}};
 st="in";api.save();api.render();sync()}

/* ── 맞추기 ── */
function changed(){if(!on||frozen||st!=="in"||!H.meta||sig()===tried)return;clearTimeout(timer);timer=setTimeout(function(){sync()},1500)}
function sync(){
 if(!on||frozen||hold||st!=="in")return Promise.resolve();
 if(busy){again=true;return busy}
 clearTimeout(timer);clearTimeout(retry);
 return busy=run().then(function(wait){
   if(frozen)return;var was=pend;pend=false;if(wait)retry=setTimeout(function(){sync()},3000);if(was||saving)api.render()
  },function(){busy=null;later()}).then(function(){busy=null;if(again){again=false;return sync()}})}
function run(){
 var uid;
 return lib().then(function(){return sb.auth.getSession()}).then(function(r){
  if(!r.data.session){if(ls.get(AUTH))throw new Error("offline");st=H.meta?"lapsed":"out";user=null;api.render();return}
  if(!sure()||user.id!==r.data.session.user.id)return enter(r.data.session.user);
  uid=user.id;
  return Promise.all([sb.from("profiles").select("id").eq("id",uid).then(ok),sb.from("saved_places").select("place_id").eq("user_id",uid).then(ok),
   sb.from("trips").select("id,name,start_date,day_count,selected_plan,extra,saved_at,plans(slot,extra,plan_items(day_no,start_min,duration_min,kind,place_id,custom_name,details))").eq("user_id",uid).order("created_at").then(ok)]).then(function(v){
    if(frozen||st!=="in")return;
    if(!v[0].length)return gone();
    /* 창을 열어 두었거나 되돌리기가 떠 있으면, 쓰던 것이 바뀌지 않게 조금 뒤에 한다 */
    if(api.busy())return true;
    var job=merge(v[1].map(function(x){return x.place_id}),v[2]);tried=sig();return push(job,uid)})})}
/* 계정과 기기를 견준다. 마지막으로 맞춘 뒤 한쪽만 바뀌었으면 그쪽을, 둘 다 바뀌었으면 지금 저장하는 이 기기를 따른다 */
function merge(rs,rows){
 var m=H.meta,all=api.trips(),l=mine(),byId={},job={put:[],del:[],add:[],rem:[]},pulled=false,extra=[],lost=[],seen={};
 l.forEach(function(t){byId[t.id]=t});
 rows.forEach(function(r){
  var t=byId[r.id],b=m.trips[r.id],fresh=function(){var n=unpack(r);m.trips[r.id]={at:r.saved_at,body:canon(pack(n))};pulled=true;return n};seen[r.id]=1;
  if(!t){if(b)job.del.push(r.id);else extra.push(fresh());return}
  var body=canon(pack(t));
  if(!b){if(body===canon(pack(unpack(r)))){m.trips[r.id]={at:r.saved_at,body:body};return}
   /* 맞춘 적이 없는데 내용이 다르면 둘 다 남긴다 */
   t.id=uuid();job.put.push(t);extra.push(fresh());return}
  if(body!==b.body)job.put.push(t);
  else if(b.at!==r.saved_at){var n=fresh();Object.keys(t).forEach(function(k){delete t[k]});Object.assign(t,n)}});
 l.forEach(function(t){if(seen[t.id]||job.put.indexOf(t)>=0)return;var b=m.trips[t.id];
  if(b&&b.body===canon(pack(t))){delete m.trips[t.id];lost.push(t);pulled=true}else job.put.push(t)});
 Object.keys(m.trips).forEach(function(id){if(!seen[id]&&!byId[id])delete m.trips[id]});
 var s=api.saved(),keep=s.filter(function(id){return rs.indexOf(id)>=0||m.saved.indexOf(id)<0}),more=rs.filter(function(id){return s.indexOf(id)<0&&m.saved.indexOf(id)<0&&api.has(id)});
 job.rem=rs.filter(function(id){return s.indexOf(id)<0&&m.saved.indexOf(id)>=0});
 job.add=keep.filter(function(id){return rs.indexOf(id)<0&&!m.skip[id]});
 if(keep.length!==s.length||more.length)pulled=true;
 m.saved=keep.filter(function(id){return rs.indexOf(id)>=0}).concat(more,job.rem);
 if(pulled){var trips=all.filter(function(t){return lost.indexOf(t)<0}).concat(extra);if(extra.length)trips=trips.filter(function(t){return!blank(t)||m.trips[t.id]});api.set(trips,keep.concat(more))}
 api.save();if(pulled)api.render();
 return job}
function push(job,uid){
 var m=H.meta,bad=null,step=Promise.resolve(),then=function(f){step=step.then(function(){if(!frozen)return f()}).catch(function(e){bad=bad||e})};
 job.put.forEach(function(t){then(function(){var p=pack(t);return sb.rpc("save_trip",{t:p}).then(ok).then(function(at){m.trips[p.id]={at:at,body:canon(p)}})})});
 job.del.forEach(function(id){then(function(){return sb.from("trips").delete().eq("id",id).eq("user_id",uid).then(ok).then(function(){delete m.trips[id]})})});
 if(job.rem.length)then(function(){return sb.from("saved_places").delete().eq("user_id",uid).in("place_id",job.rem).then(ok).then(function(){m.saved=m.saved.filter(function(id){return job.rem.indexOf(id)<0})})});
 var put=function(ids){return sb.from("saved_places").upsert(ids.map(function(id){return{place_id:id}}),{onConflict:"user_id,place_id",ignoreDuplicates:true}).then(ok).then(function(){m.saved=m.saved.concat(ids)})};
 /* 그 사이 가려진 장소가 섞이면 하나씩 넣고, 가려진 곳은 기기에만 둔다 */
 if(job.add.length)then(function(){return put(job.add).catch(function(e){if(!/place_hidden|foreign key/.test(e.message))throw e;
  return job.add.reduce(function(p,id){return p.then(function(){return put([id]).catch(function(x){if(!/place_hidden|foreign key/.test(x.message))throw x;m.skip[id]=1})})},Promise.resolve())})});
 return step.then(function(){if(!frozen)api.save();if(bad)throw bad})}

/* ── 나가기 ── */
/* 새로 열리기 전까지 화면을 못 누르게 한다. 이때 고친 것은 저장되지 않는다 */
function leave(all){freeze();document.getElementById("app").inert=true;api.wipe(all);return quit().then(function(){location.reload()})}
function out(){
 box("로그아웃하시겠어요?",'<p>담은 곳과 일정은 계정에 남아 있어요.</p>',[["no","취소",1],["yes","로그아웃"]],function(v){if(v==="yes")setTimeout(outNow,0)})}
/* 창이 떠 있으면 맞추기가 미뤄지므로(api.busy) 모두 닫고, 못 올린 것을 마저 올린 뒤 나간다 */
function outNow(){
 closeAll();var s=document.getElementById("snack");if(s)s.remove();
 var bye=function(){ss.set(BACK,JSON.stringify({toast:"로그아웃되었어요"}));return leave(false)};
 api.toast("로그아웃하고 있어요");
 sync().then(function(){return sync()}).then(function(){
  if(!pend&&!dirty())return bye();
  box("저장하지 못한 내용이 있어요",'<p>지금 로그아웃하면 아직 계정에 저장하지 못한 내용이 삭제됩니다.</p>',[["no","취소",1],["yes","로그아웃"]],function(v){if(v==="yes")bye()})})}
function byePage(){
 page("회원탈퇴",'<h2>탈퇴하기 전에<br>확인해 주세요</h2><ul class="hhp-dot"><li>계정과 담은 곳, 여행, 일정이 모두 삭제됩니다.</li><li>이 기기에 남긴 후기도 삭제됩니다.</li><li>삭제한 내용은 복구할 수 없습니다.</li></ul><label class="hhl-c"><input type="checkbox" data-must><span>안내 사항을 모두 확인했습니다</span></label>',[["back","취소",1],["yes","탈퇴하기"]],function(v,done){
  if(v!=="yes")return;done(false);hold=true;clearTimeout(timer);clearTimeout(retry);
  (busy||Promise.resolve()).then(function(){return lib()}).then(function(){if(!sure())throw new Error("unsure");return sb.rpc("delete_my_account")}).then(ok).then(function(){ss.set(BACK,JSON.stringify({toast:"탈퇴가 완료되었어요"}));return leave(true)}).catch(function(){hold=false;done("탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요")});return false})}
/* "저장한 내용 모두 지우기": 로그인했으면 계정에 있는 것부터 지운다. 못 지우면 기기 것도 그대로 둔다 */
function wipe(){
 if(!H.inside())return Promise.resolve();
 if(!sure()||!sb)return Promise.reject(new Error("offline"));
 hold=true;clearTimeout(timer);clearTimeout(retry);
 return(busy||Promise.resolve()).then(function(){return sb.from("trips").delete().eq("user_id",user.id).then(ok)}).then(function(){return sb.from("saved_places").delete().eq("user_id",user.id).then(ok)}).catch(function(e){hold=false;throw e})}

/* ── 화면 ── */
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function layers(){return document.querySelectorAll(".hhl")}
function closeAll(){Array.prototype.forEach.call(layers(),function(o){o.remove()})}
/* 창과 화면이 함께 쓰는 틀. go(누른 것, 잠그기)가 false를 돌려주면 닫지 않는다.
   잠그기(false) 처리 중, 잠그기("글") 풀고 그 글을 보임, 잠그기(true) 닫기. data-must를 모두 고르기 전에는 "yes"를 못 누른다 */
function layer(cls,html,go){
 var m=document.createElement("div");m.className="shade dyn on hhl"+cls;m.innerHTML=html;
 var can=function(){var y=m.querySelector('[data-v="yes"]'),l=m.querySelectorAll("[data-must]"),n=m.querySelectorAll("[data-must]:checked").length,a=m.querySelector("[data-all]");if(y&&l.length)y.disabled=n<l.length;if(a)a.checked=n===l.length};
 var lock=function(v){if(v===true){m.remove();return}if(v&&!m.isConnected){api.toast(v);return}Array.prototype.forEach.call(m.querySelectorAll("button,input"),function(b){b.disabled=v===false});m.querySelector(".err").textContent=v||"";if(v!==false)can()};
 m.addEventListener("change",function(e){if(e.target.matches("[data-all]"))Array.prototype.forEach.call(m.querySelectorAll("[data-must]"),function(c){c.checked=e.target.checked});can()});
 m.addEventListener("click",function(e){e.stopPropagation();var b=e.target.closest("[data-v]");if(!b)return;if(go(b.dataset.v,lock)!==false)m.remove()});
 document.getElementById("app").appendChild(m);can();return m}
function acts(btns){return'<p class="err" aria-live="polite"></p>'+(btns.length?'<div class="acts">'+btns.map(function(b){return'<button type="button" class="btn'+(b[2]?" line":"")+'" data-v="'+b[0]+'">'+esc(b[1])+'</button>'}).join("")+'</div>':"")}
function box(title,body,btns,go){
 var m=layer(" hhb",'<div class="modal" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h3>'+esc(title)+'</h3>'+body+acts(btns)+'</div>',go);
 m.querySelector(".acts .btn:last-child").focus();return m}
function page(title,body,btns,go){
 var m=layer(" hhp",'<section role="dialog" aria-label="'+esc(title)+'" tabindex="-1"><header><button type="button" data-v="back" aria-label="뒤로">'+ARROW+'</button><strong>'+esc(title)+'</strong></header><div class="hhp-in">'+body+acts(btns)+'</div></section>',go);
 under();m.firstChild.focus({preventScroll:true});return m}
/* PC에서는 사이트 메뉴 아래부터, 휴대폰이거나 장소 화면이 열려 있으면 전체를 덮는다 */
function under(){var t=document.querySelector("#app>.top"),y=innerWidth>760&&!document.querySelector("#sheetwrap.on")?Math.max(0,t.getBoundingClientRect().bottom):0;Array.prototype.forEach.call(document.querySelectorAll(".hhp"),function(m){m.style.top=y+"px";m.firstChild.setAttribute("aria-modal",String(!y))})}
var ARROW='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';
/* 구글이 정한 로고 그대로 쓴다. 색과 모양을 바꾸지 않는다 */
var G='<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
function doc(f,t){return'<a href="'+f+'.html" target="_blank" rel="noopener">'+t+'</a>'}
function act(k){
 if(k==="ask"){track("login_start");askPage()}
 else if(k==="later"){ls.set(LATER,"1");api.render()}
 else if(k==="join"){if(user&&!prof)start();else if(prof&&(!prof.age_confirmed_at||!prof.terms_agreed_at))joinPage();else if(user)ready()}
 else if(k==="retry"){if(!H.meta)start();else sync()}
 else if(k==="account")accountPage()}
/* 카카오톡 같은 앱 안의 화면에서는 구글이 로그인을 받지 않는다 */
function inApp(){return/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|\bLine\/|DaumApps|; wv\)/i.test(navigator.userAgent)}
function askPage(){
 closeAll();var no=inApp();
 page("",'<div class="hhp-hi"><img src="assets/logo.svg" alt="혼행" width="99" height="40"><p>혼자 떠나는 소도시 여행</p></div><div class="hhp-or"><span>로그인/회원가입</span></div>'+(no?'<p class="hhp-no"><b>이 앱에서는 Google 로그인을 할 수 없어요</b>주소를 복사해 크롬이나 사파리에서 열어 주세요.</p><button type="button" class="btn" data-v="copy">주소 복사</button>':'<button type="button" class="hhp-g" data-v="yes">'+G+'<span>Google로 계속하기</span></button>')+'<button type="button" class="linkbtn" data-v="back">로그인 없이 둘러보기</button><p class="hhp-doc">'+doc("terms","이용약관")+doc("privacy","개인정보처리방침")+'</p>',[],function(v,done){
  if(v==="copy"){var u=new URL(location.href);if(window.HH_LOGIN==="test")u.searchParams.set("login","1");Promise.resolve().then(function(){return navigator.clipboard.writeText(u.href)}).then(function(){api.toast("주소를 복사했어요")},function(){api.toast("복사하지 못했어요")});return false}
  if(v!=="yes")return;done(false);api.save();
  lib().then(function(){ss.set(BACK,JSON.stringify(api.where()));return sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:"select_account"}}})}).then(ok).catch(function(){ss.del(BACK);done("로그인하지 못했어요. 다시 시도해 주세요")});
  return false}).classList.add("hhp-login")}
function joinPage(){
 closeAll();
 var m=page("회원가입",'<h2>약관에 동의해 주세요</h2><label class="hhl-c all"><input type="checkbox" data-all><span>전체 동의</span></label><label class="hhl-c"><input type="checkbox" data-must><span>[필수] 만 14세 이상입니다</span></label><div class="hhl-r"><label class="hhl-c"><input type="checkbox" data-must><span>[필수] 이용약관 동의</span></label>'+doc("terms","보기")+'</div><p class="hhp-note">Google 계정의 이메일, 이름, 프로필 사진을 회원 관리에 이용하고, 탈퇴하면 삭제합니다. '+doc("privacy","개인정보처리방침")+'</p>',[["yes","동의하고 가입하기"]],function(v,done){
  if(v==="back"){box("회원가입을 그만두시겠어요?",'<p>이 기기에 저장한 내용은 그대로 남아 있어요.</p>',[["no","그만두기",1],["yes","계속하기"]],function(x,wait){
    if(x==="yes")return;wait(false);
    /* 방금 만든 계정만 지운다. 전에 가입을 마친 사람은 로그인만 푼다 */
    (prof.age_confirmed_at?Promise.resolve():sb.rpc("delete_my_account").then(ok)).then(function(){closeAll();return quit()}).catch(function(){wait("처리하지 못했어요. 잠시 후 다시 시도해 주세요")});return false});return false}
  done(false);var now=new Date().toISOString();
  sb.from("profiles").update({age_confirmed_at:prof.age_confirmed_at||now,terms_agreed_at:now,terms_version:TERMS}).eq("id",user.id).select("id").then(ok).then(function(l){if(!l.length)throw new Error("gone");prof.age_confirmed_at=prof.terms_agreed_at=now;done(true);track("sign_up",{method:"Google"});api.toast("가입이 완료되었어요");return ready()}).catch(function(){done("가입하지 못했어요. 잠시 후 다시 시도해 주세요")});
  return false});return m}
function info(){var d=user&&user.user_metadata||{},n=String(d.full_name||d.name||"").trim(),p=String(d.avatar_url||d.picture||"");return{name:n,mail:user&&user.email||"",pic:/^https:\/\//.test(p)?p:""}}
function face(i){return'<i class="hhl-f" aria-hidden="true">'+esc(Array.from(i.name||i.mail||"회")[0])+(i.pic?'<img src="'+esc(i.pic)+'" alt="" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</i>'}
function accountPage(){
 if(!H.inside())return;closeAll();
 var i=info(),item=function(v,t){return'<li><button type="button" data-v="'+v+'">'+t+'<i>›</i></button></li>'},link=function(f,t){return'<li><a href="'+f+'.html" target="_blank" rel="noopener">'+t+'<i>›</i></a></li>'};
 page("계정 관리",'<div class="hhl-me">'+face(i)+'<div><b>'+esc(i.name||"회원")+'</b><small>'+G.replace(/"20"/g,'"14"')+'Google 계정으로 로그인</small></div></div><ul class="hhp-ls">'+(i.mail?'<li><p>이메일<span>'+esc(i.mail)+'</span></p></li>':'')+'</ul><ul class="hhp-ls">'+(window.HHConsent&&HHConsent.on?item("visit","방문 기록 설정"):'')+link("terms","이용약관")+link("privacy","개인정보처리방침")+item("erase","저장한 내용 모두 지우기")+'</ul><ul class="hhp-ls"><li><button type="button" data-v="out">로그아웃</button></li></ul><p class="hhp-note">후기는 이 기기에만 저장돼요. 로그아웃해도 이 기기에 남아 있어요.</p><button type="button" class="linkbtn" data-v="bye">회원탈퇴</button>',[],function(v){
  if(v==="back")return;
  if(v==="out")out();else if(v==="bye")byePage();else if(v==="erase")api.reset();else if(v==="visit"){HHConsent.ask();return}
  return false})}
function row(text,btn,state){return'<div class="loginrow" data-st="'+state+'"><p class="small">'+text+'</p>'+(btn?'<button class="btn sm" data-login="'+btn[0]+'">'+btn[1]+'</button>':'')+'</div>'}
function card(t,d,state){return'<button type="button" class="loginrow lead" data-login="ask" data-st="'+state+'"><span><b>'+t+'</b><small>'+d+'</small></span><i>›</i></button>'}
function line(){
 if(!on)return'<p class="small sub">담은 곳과 일정은 이 기기에만 저장돼요.</p>';
 if(st==="wait")return row("로그인하고 있어요",null,"wait");
 if(st==="join")return row("회원가입을 완료해 주세요",["join","계속하기"],"join");
 if(st==="lapsed")return card("로그인이 만료되었어요","다시 로그인해 주세요","lapsed");
 if(st==="out")return card("로그인/회원가입","로그인하면 다른 기기에서도 볼 수 있어요","out");
 saving=!pend&&dirty();var i=info();
 return'<button type="button" class="loginrow hhl-me" data-login="account" data-st="'+(pend?"pend":saving?"saving":"in")+'">'+face(i)+'<span><b>'+esc(i.name||"회원")+'님</b><small>'+(saving?"저장하고 있어요":"계정 관리")+'</small></span><i>›</i></button>'+(pend?row("아직 계정에 저장하지 못했어요",["retry","다시 시도"],"retry"):'')}
/* 일정에 장소가 들어간 뒤 한 번 권한다. "나중에"를 누르면 다시 권하지 않는다 */
function nudge(t){
 if(!on||st!=="out"||ls.get(LATER)||t.name===TRIAL||!t.alts.some(function(a){return a.days.some(function(d){return d.some(function(e){return e.id})})}))return"";
 if(api&&!seenNudge){seenNudge=true;track("login_prompt")}
 return'<div class="loginrow ask"><p class="small">로그인하면 다른 기기에서도 이 일정을 볼 수 있어요</p><span><button class="linkbtn" data-login="later">나중에</button><button class="btn sm" data-login="ask">로그인</button></span></div>'}
})();
