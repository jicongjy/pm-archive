// node render.mjs stills <폴더> 1.5 3 ...   또는   node render.mjs video <출력.mp4> [소리]
import {spawn} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {pathToFileURL} from 'node:url';
const [mode,out,...rest]=process.argv.slice(2),dir=fs.mkdtempSync(path.join(os.tmpdir(),'hh-')),port=9400+Math.floor(Math.random()*400);
const html=path.join(import.meta.dirname,'..','261223_혼행_소개영상_홍지영_4.html');
const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port='+port,'--user-data-dir='+dir,'--no-first-run','--mute-audio',pathToFileURL(html).href],{stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));let tg;for(let i=0;i<80&&!tg;i++){await wait(250);try{tg=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type=='page')}catch{}}
const ws=new WebSocket(tg.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const cb={};ws.onmessage=m=>{const d=JSON.parse(m.data);cb[d.id]?.(d)};
const ev=async e=>{const d=await new Promise(r=>{cb[++id]=r;ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:e,returnByValue:true,awaitPromise:true}}))});if(d.error||d.result.exceptionDetails)throw Error(JSON.stringify(d.error||d.result.exceptionDetails.exception?.description));return d.result.result.value};
try{for(let i=0;i<80&&!(await ev('window.READY===true'));i++)await wait(200);
 const shot=async(t,q)=>Buffer.from((await ev(`draw(${t}),cv.toDataURL('image/jpeg',${q})`)).split(',')[1],'base64');
 if(mode=='stills'){fs.mkdirSync(out,{recursive:true});for(const t of rest)fs.writeFileSync(path.join(out,String(Number(t).toFixed(2)).padStart(5,'0')+'.jpg'),await shot(t,.88))}
 else{const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-',...(rest[0]&&rest[0]!='-'?['-i',rest[0]]:[]),'-c:v','libx264','-preset','medium','-crf','17','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',...(rest[0]&&rest[0]!='-'?['-c:a','aac','-b:a','192k']:[]),'-t','60','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
  const [F0,F1]=[+(rest[1]??0),+(rest[2]??1800)];for(let f=F0;f<F1;f++){const b=await shot(f/30,.95);if(!ff.stdin.write(b))await new Promise(r=>ff.stdin.once('drain',r));if(f%300==0)console.log('frame',f)}
  ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));console.log('ffmpeg',code)}
}finally{ws.close();ch.kill()}process.exit(0)
