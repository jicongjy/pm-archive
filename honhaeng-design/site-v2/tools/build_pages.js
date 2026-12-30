// 장소, 코스, 지역마다 고유 주소의 페이지를 만든다. 틀 하나에 자료를 끼워 넣는다.
// 실행: node tools/build_pages.js [공개 주소]   예: node tools/build_pages.js https://example.kr/
// 공개 주소를 주면 대표 주소(canonical)와 sitemap.xml, robots.txt도 만든다.
const fs=require('fs'),path=require('path'),root=path.dirname(__dirname);global.window={};
require(root+'/data.js');require(root+'/courses.js');try{require(root+'/titles.js')}catch(e){}
fs.readdirSync(root).filter(f=>/^courses-.+\.js$/.test(f)).sort().forEach(f=>require(root+'/'+f));
const P=window.HH_PLACES,C=window.HH_COURSES,BASE=process.argv[2]?process.argv[2].replace(/\/?$/,'/'):'';
const esc=t=>String(t||'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
const lines=t=>String(t||'').replace(/\s*-(?:\s+(?=[가-힣])|\s*(?=준비|휴게|브레이크|마지막|주문|입장|매표|동절기|하절기))/g,'\n').split('\n').map(l=>l.replace(/^\s*-\s*/,'')).filter(Boolean).map(esc).join('<br>');
const bare=n=>String(n).replace(/\s*\[[^\]]*\]/g,'').replace(/\s*\((?:공주|청도|삼척|영월|하동|강원고생대 국가지질공원|[^()]*영농조합법인)\)/g,'');
const T=window.HH_TITLES||{},HOOK={};C.forEach(c=>c.days.flat().forEach(s=>{if(!HOOK[s[0]])HOOK[s[0]]=s[2]}));
const raw=p=>p.lic==='3'?' class="raw"':'';
const out=root+'/p';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
const urls=[];
function page(file,title,desc,img,body,ld){
 urls.push('p/'+file);
 fs.writeFileSync(out+'/'+file,`<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | 혼행</title><meta name="description" content="${esc(desc.slice(0,150))}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc.slice(0,150))}"><meta property="og:type" content="website">
${img?`<meta property="og:image" content="${esc(img)}">`:''}${BASE?`<link rel="canonical" href="${BASE}p/${file}"><meta property="og:url" content="${BASE}p/${file}">`:''}
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="../assets/icon-180.png"><link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><link rel="stylesheet" href="../page.css">
${ld?`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>`:''}
</head><body><header><a href="../index.html"><img src="../assets/favicon.svg" alt="" width="24" height="24">혼행</a><a href="index.html">전체 장소와 코스</a></header><main>${body}</main>
<footer>쉬는 날과 영업시간은 바뀔 수 있어요. 떠나기 전에 한 번 더 확인해 주세요. 장소 정보와 사진: 한국관광공사</footer></body></html>
`);}
const row=(k,v)=>v?`<dt>${k}</dt><dd>${v}</dd>`:'';
const card=(href,p,title,sub)=>`<a class="card" href="${href}">${p&&p.photo?`<img${raw(p)} loading="lazy" src="${esc(p.photo)}" alt="">`:'<span class="noimg"></span>'}<b>${esc(bare(title))}</b><small>${esc(sub)}</small></a>`;
const byName=n=>P.find(p=>p.name===n);
for(const p of P){
 const desc=`${HOOK[p.name]?HOOK[p.name]+'. ':''}${p.region} ${bare(p.name)}에 혼자 가기 전에 영업시간, 쉬는 날, 주소를 확인해 보세요.`;
 const near=P.filter(q=>q.region===p.region&&q!==p&&q.cat!=='레저').map(q=>[Math.hypot(q.lat-p.lat,q.lng-p.lng),q]).sort((a,b)=>a[0]-b[0]).slice(0,4).map(a=>a[1]);
 page(p.id+'.html',`${p.region} ${bare(p.name)}`,desc,p.lic==='1'?p.photo:'',
 `<nav><a href="${encodeURIComponent(p.region)}.html">${p.region}</a> / ${p.cat}</nav><h1>${esc(bare(p.name))}</h1>${HOOK[p.name]?`<p class="lead">${esc(HOOK[p.name])}</p>`:''}
${p.photo?`<figure><img${raw(p)} src="${esc(p.photo)}" alt="${esc(p.name)} 사진"><figcaption>사진: 한국관광공사</figcaption></figure>`:''}
<dl>${row('영업시간',lines(p.ht))}${row('휴무',lines(p.ct))}${row('대표',esc(p.menu))}${row('요금',lines(p.fee))}${row('주소',esc(p.addr))}${row('주차',lines(p.park))}</dl>
<p class="acts"><a class="btn" href="../index.html#p/${p.id}">혼행에서 보기</a><a class="btn line" target="_blank" rel="noopener" href="https://map.kakao.com/link/to/${encodeURIComponent(p.name.replace(/,/g,' '))},${p.lat},${p.lng}">길찾기</a></p>
<h2>가까운 곳</h2><div class="grid">${near.map(q=>card(q.id+'.html',q,q.name,q.cat)).join('')}</div>`,
 {'@context':'https://schema.org','@type':p.cat==='음식점'?'Restaurant':p.cat==='카페'?'CafeOrCoffeeShop':'TouristAttraction',name:p.name,address:p.addr,geo:{'@type':'GeoCoordinates',latitude:p.lat,longitude:p.lng}});
}
for(const c of C){
 const first=c.days.flat().map(s=>byName(s[0])).find(p=>p&&p.lic==='1');
 page(c.id+'.html',c.title,c.why,first?first.photo:'',
 `<nav><a href="${encodeURIComponent(c.region)}.html">${c.region}</a> / 코스</nav><h1>${esc(c.title)}</h1><p class="lead">${esc(c.why)}</p>
${c.ride?'<p class="note">중간에 버스나 차를 타야 해요. 떠나기 전에 버스 시간을 확인해 주세요.</p>':''}<p class="note">1인분이 되는지는 식당에 확인해 주세요.</p>
${c.days.map((d,i)=>`${c.days.length>1?`<h2>${i+1}일차</h2>`:''}<ol>${d.map(s=>{const p=byName(s[0]);return`<li><a href="${p.id}.html">${esc(bare(p.name))}</a><span>${esc(s[2])}</span></li>`}).join('')}</ol>`).join('')}
<p class="acts"><a class="btn" href="../index.html#c/${c.id}">혼행에서 코스 보기</a></p>`);
}
const regions=[...new Set(P.map(p=>p.region))];
for(const r of regions){
 const list=P.filter(p=>p.region===r),cs=C.filter(c=>c.region===r),cats=[...new Set(list.map(p=>p.cat))];
 page(r+'.html',`${r} 혼자 여행 갈 곳`,`${r}에 혼자 가기 전에 음식점, 카페, 산책길, 유적의 영업시간을 확인해 보세요.`,'',
 `<h1>${r}, 혼자 가 볼 곳</h1>${cs.length?`<h2>코스</h2><ul>${cs.map(c=>`<li><a href="${c.id}.html">${esc(c.title)}</a></li>`).join('')}</ul>`:''}
${cats.map(k=>`<h2>${k}</h2><ul class="cols">${list.filter(p=>p.cat===k).map(p=>`<li><a href="${p.id}.html">${esc(bare(p.name))}</a></li>`).join('')}</ul>`).join('')}`);
}
page('index.html','전체 장소와 코스','지역별 장소와 코스를 모았어요.','',`<h1>전체 장소와 코스</h1><ul>${regions.map(r=>`<li><a href="${encodeURIComponent(r)}.html">${r}</a></li>`).join('')}</ul>`);
if(BASE){
 fs.writeFileSync(root+'/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['index.html',...urls].map(u=>`<url><loc>${BASE}${encodeURI(u)}</loc></url>`).join('\n')+'\n</urlset>\n');
 fs.writeFileSync(root+'/robots.txt',`User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);
}
console.log('pages',urls.length);
