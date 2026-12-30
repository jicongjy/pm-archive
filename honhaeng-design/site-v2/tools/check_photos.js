// 장소 사진이 모두 열리는지 확인한다. 실행: node tools/check_photos.js   (사진 서버에 부담을 주지 않게 한 번에 12장씩)
const path=require('path');global.window={};require(path.dirname(__dirname)+'/data.js');
const L=window.HH_PLACES.filter(p=>p.photo),bad=[];let i=0;
const one=async()=>{for(let p;p=L[i++];){let ok=false;for(let k=0;k<2&&!ok;k++){try{const r=await fetch(p.photo,{signal:AbortSignal.timeout(15000)});if(r.body)r.body.cancel();ok=r.ok&&/^image/.test(r.headers.get('content-type')||'')}catch(e){}}if(!ok)bad.push(p.region+' '+p.name+' '+p.photo)}};
Promise.all(Array.from({length:12},one)).then(()=>{bad.forEach(b=>console.log(b));console.log('사진',L.length,'안 열림',bad.length);process.exitCode=bad.length?1:0});
