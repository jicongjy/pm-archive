/* 방문 기록 동의. 번호(config.js)가 있을 때만 묻고, 허용한 사람만 GA4와 Clarity를 불러온다.
   거부하거나 답하지 않으면 아무것도 불러오지도, 보내지도 않는다.
   내 컴퓨터(localhost)에서는 켜지 않는다. 시험할 때만 주소 뒤에 ?consent=1 을 붙인다 */
(function(){
var KEY="honhaeng-consent",GA=window.HH_GA4_ID,CL=window.HH_CLARITY_ID,box=null;
var local=/^(localhost|127\.|\[::1\])/.test(location.hostname)&&!/[?&]consent=1/.test(location.search);
var on=!!(GA||CL)&&!local;
function read(){try{return localStorage.getItem(KEY)}catch(e){return null}}
function write(v){try{localStorage.setItem(KEY,v)}catch(e){}}
function add(u){var e=document.createElement("script");e.async=true;e.src=u;document.head.appendChild(e)}
/* 주소에서 별명 같은 값은 빼고, 어디서 왔는지(utm)만 남긴다 */
function place(){var q=[];new URLSearchParams(location.search).forEach(function(v,k){if(/^utm_(source|medium|campaign|content|term)$/.test(k))q.push(k+"="+encodeURIComponent(v))});return location.origin+location.pathname+(q.length?"?"+q.join("&"):"")}
function start(){
 if(window.HHConsent.ok)return;window.HHConsent.ok=true;
 if(GA){window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};
  gtag("js",new Date());gtag("config",GA,{send_page_view:false,page_location:place(),page_referrer:document.referrer?new URL(document.referrer).origin:"",allow_google_signals:false,allow_ad_personalization_signals:false});add("https://www.googletagmanager.com/gtag/js?id="+GA)}
 /* 초대 주소에는 친구 별명이 들어 있어 클래리티를 켜지 않는다 */
 if(CL&&!/[?&]v=/.test(location.search)){window.clarity=window.clarity||function(){(clarity.q=clarity.q||[]).push(arguments)};add("https://www.clarity.ms/tag/"+CL)}
}
function wipe(){document.cookie.split(";").forEach(function(c){var n=c.split("=")[0].trim();if(/^(_ga|_clck|_clsk)/.test(n))["",";domain="+location.hostname,";domain=."+location.hostname].forEach(function(d){document.cookie=n+"=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/"+d})})}
function close(){if(box){box.remove();box=null}}
function pick(yes){
 var was=window.HHConsent.ok;write(yes?"yes":"no");close();
 if(yes){start();dispatchEvent(new Event("honhaeng-consent"))}
 else if(was){wipe();location.reload()}
}
function ask(){
 if(!on||box)return;
 box=document.createElement("section");box.className="hhc";box.setAttribute("aria-label","방문 기록 동의");
 box.innerHTML='<b>방문 기록을 남겨도 될까요?</b><p>어떤 화면을 보는지 기록해 불편한 곳을 찾을게요. 직접 쓴 글은 기록하지 않아요.</p><details><summary>자세히</summary><p>구글 애널리틱스와 마이크로소프트 클래리티를 쓰고, 이 기기에 쿠키가 남아요. 화면을 넘긴 것과 누른 곳도 기록돼요. 허용하지 않아도 쓰는 데 차이는 없고, 마이페이지에서 언제든 바꿀 수 있어요.</p></details><div><button type="button" data-c="no">허용 안 함</button><button type="button" data-c="yes">허용</button></div>';
 box.onclick=function(e){var b=e.target.closest("[data-c]");if(b){e.stopPropagation();pick(b.dataset.c==="yes")}};
 document.body.appendChild(box);
}
window.HHConsent={on:on,ok:false,ask:ask};
if(!on)return;
var css=document.createElement("style");
css.textContent='.hhc{position:fixed;z-index:60;right:20px;bottom:20px;width:min(400px,calc(100vw - 24px));box-sizing:border-box;padding:18px;border:1px solid #E9E9E6;border-radius:20px;background:#fff;color:#232323;box-shadow:0 8px 28px rgba(0,0,0,.14);word-break:keep-all;font-family:inherit}.hhc b{font-size:16px;letter-spacing:-.01em}.hhc p{margin:6px 0 14px;font-size:13px;line-height:1.55;color:#5f5f5f}.hhc p{margin-bottom:6px}.hhc details{margin:0 0 12px;font-size:13px;color:#5f5f5f}.hhc summary{display:inline-block;padding:6px 0;cursor:pointer;text-decoration:underline;text-underline-offset:3px;list-style:none}.hhc summary::-webkit-details-marker{display:none}.hhc details p{margin:0}.hhc div{display:grid;grid-template-columns:1fr 1fr;gap:8px}.hhc button{min-height:44px;border:1px solid #d5d5d1;border-radius:999px;background:#fff;color:#161616;font:inherit;font-size:14px;font-weight:600;cursor:pointer}@media(max-width:760px){.hhc{left:12px;right:12px;width:auto;bottom:calc(76px + env(safe-area-inset-bottom))}}';
document.head.appendChild(css);
var v=read();if(v==="yes")start();else if(v!=="no")ask();
})();
