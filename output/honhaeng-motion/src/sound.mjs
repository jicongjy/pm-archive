// 음악과 효과음을 계산으로 만든다(외부 음원 없음)
import fs from 'node:fs';const SR=44100,N=SR*60,l=new Float32Array(N),r=new Float32Array(N),wl=new Float32Array(N),wr=new Float32Array(N);
let sd=7;const rn=()=>((sd=(sd*16807)%2147483647)/1073741823.5)-1;const hz=m=>440*2**((m-69)/12);
function add(t0,d,f,{v=.2,pan=0,wet=.3}={}){const s=Math.floor(t0*SR),n=Math.floor(d*SR),a=Math.cos((pan+1)*Math.PI/4),b=Math.sin((pan+1)*Math.PI/4);for(let i=0;i<n&&s+i<N;i++){if(s+i<0)continue;const x=f(i/SR,i)*v;l[s+i]+=x*a;r[s+i]+=x*b;wl[s+i]+=x*a*wet;wr[s+i]+=x*b*wet}}
const S=(f,t)=>Math.sin(2*Math.PI*f*t);
const pluck=(t,m,v=.12,pan=0,d=1.6)=>{const f=hz(m);add(t,d,x=>Math.min(1,x*250)*(S(f,x)*Math.exp(-3.2*x)+.35*S(2*f,x)*Math.exp(-6*x)+.12*S(4.01*f,x)*Math.exp(-14*x))*Math.min(1,(d-x)*8),{v,pan,wet:.45})};
const pad=(t,d,ms,v=.03)=>ms.forEach((m,i)=>[-.12,.12].forEach(c=>{const f=hz(m+c*.5);add(t,d,x=>Math.min(1,x/.7)*Math.min(1,(d-x)/.7)*(S(f,x)+.3*S(2*f,x)+.12*S(3*f,x)),{v,pan:c*5,wet:.5})}));
const bass=(t,m,d=.9,v=.17)=>{const f=hz(m);add(t,d,x=>Math.min(1,x*90)*Math.exp(-2.4*x)*Math.min(1,(d-x)*15)*(S(f,x)+.25*S(2*f,x)),{v,wet:.05})};
const noise=(t,d,env,c0,c1,v,pan=0)=>{let y=0,z=0;add(t,d,x=>{const p=x/d,c=c0+(c1-c0)*p,k=1-Math.exp(-2*Math.PI*c/SR),n=rn();y+=k*(n-y);z+=k*.25*(y-z);return(y-z)*env(p)},{v,pan,wet:.2})};
const whoosh=(t,v=.5)=>noise(t-.3,.62,p=>Math.sin(Math.PI*p)**2,500,4200,v),cover=(t,v=.45)=>noise(t-.55,1,p=>Math.sin(Math.PI*p)**1.5,250,1500,v);
const thump=(t,f=70,v=.35,d=.3)=>{let ph=0;add(t,d,x=>{ph+=2*Math.PI*(f+f*1.4*Math.exp(-x*40))/SR;return Math.sin(ph)*Math.exp(-x*15)},{v,wet:.15})};
const step=(t,v=.3,pan=0)=>{thump(t,78,v,.16);noise(t,.07,p=>(1-p)**3,2600,900,v*.9,pan)};
const ding=(t,m=84,v=.09,pan=0)=>pluck(t,m,v,pan,1.4);const click=(t,v=.15)=>noise(t,.03,p=>(1-p)**4,6000,3000,v);
// 0~6: 음이 하나씩 줄어들다가 화면이 멀어지며 멈춘다
[[0,45,[57,60,64]],[2.1,41,[57,60,65]],[4.1,40,[56,59,64]]].forEach(([t,b,c])=>{pad(t,2.3,c,.018);bass(t+.02,b,1.8,.16)});
[[.05,69],[.6,72],[1.2,71],[2.15,69],[2.9,65],[4.15,64]].forEach(([t,m],i)=>pluck(t,m,.08,i%2?.3:-.3));
for(let i=0;i<12;i++)i!=3&&click(.25+i*.1,.13);whoosh(2.05,.3);for(let i=0;i<9;i++)noise(2.4+i*.115,.05,p=>(1-p)**2,2600,900,.22+.01*i,-.3);thump(3.47,70,.4,.35);whoosh(4.1,.3);
const engine=(t,d,env,v=.2)=>noise(t,d,env,150,190,v*2.6);engine(4.2,1.8,p=>(1-p)*Math.min(1,p*6));noise(4.4,2,p=>Math.sin(Math.PI*p),500,900,.16);
// 6~9: 거의 조용하게
thump(7.02,48,.55,.9);pluck(7.05,45,.1,0,2);noise(6.6,2.4,p=>Math.sin(Math.PI*p),220,260,.16);
// 9~12: 불이 꺼진다
cover(9.2,.35);pad(9.2,3,[53,57,60],.013);bass(9.25,41,2.2);for(let i=0;i<30;i++)click(9.5+i*.045,.1);thump(9.65,60,.35,.5);cover(12,.3);
// 12~19: 한 사람이 내린다
engine(12,1.6,p=>Math.sin(Math.PI*Math.min(1,p*1.2))**.7);noise(13.28,.35,p=>(1-p)**2,5000,1500,.16,.3);engine(14.6,1.7,p=>Math.sin(Math.PI*p));
const steps=(a,b,n,v,pan=0)=>{for(let i=0;i<n;i++)step(a+(b-a)*i/(n-1),v,pan+(i%2?.05:-.05))};
steps(13.6,19,18,.13,.1);[[12.9,45,[57,60,64]],[16.1,41,[57,60,65]]].forEach(([t,b,c])=>{pad(t,3.2,c,.017);bass(t,b,2,.12)});[[12.9,69],[13.8,72],[14.7,76],[16.1,77],[16.9,76],[17.7,72],[18.3,69]].forEach(([t,m],i)=>pluck(t,m,.075,i%2?.3:-.3));
// 19~26: 멈칫. 음악도 멈춘다
[[19.35,64],[21.45,65],[24.35,63]].forEach(([t,m])=>{pluck(t,m,.1);thump(t,130,.16,.12)});whoosh(20.95,.2);noise(20.8,2,p=>Math.sin(Math.PI*p),700,900,.13);
whoosh(23,.25);steps(23,24.5,8,.2);noise(23,3.4,p=>Math.sin(Math.PI*p),170,190,.3);pad(23.2,3,[56,59],.012);
// 26~30: 돌아간다
steps(25.8,28.3,10,.13);engine(26.3,1.8,p=>Math.sin(Math.PI*Math.min(1,p*1.2))**.7);noise(28.35,.3,p=>(1-p)**2,5000,1500,.14,.2);engine(28.65,1.6,p=>Math.sin(Math.PI*p));pad(26.6,3.4,[57,60,64],.016);bass(26.6,45,2.4,.13);[[26.7,72],[27.4,69],[28.3,64]].forEach(([t,m])=>pluck(t,m,.075));
// 30~: 따뜻한 음악
cover(30.1,.55);const B=.625,CH=[[48,[60,64,67,71]],[43,[59,62,67,69]],[45,[60,64,67,72]],[41,[57,60,65,67]]];
for(let k=0;30.25+k*4*B<58.4;k++){const t=30.25+k*4*B,[b,c]=CH[k%4],soft=1;pad(t,4*B+.6,c,.02);bass(t,b,1.1,.17);if(k>0)bass(t+2.5*B,b+(k%2?7:0),.6,.11);
 [0,2,1,3,2,1,3,2].forEach((n,i)=>pluck(t+i*B/2,c[n]+12,i%4?.05:.075,i%2?.35:-.35,1.3));
 if(k>1&&t<54)for(let i=0;i<8;i++)noise(t+i*B/2,.05,p=>(1-p)**3,9000,7000,i%2?.13:.07,.2)}
for(let i=0;i<8;i++)thump(30.3+i*.08,120+i*14,.12,.12);ding(31.4,84,.07);whoosh(32.95,.35);
[33.85,34,34.15].forEach((t,i)=>ding(t,72+i*4,.05,i*.4-.4));ding(34.75,79,.08);ding(34.87,84,.08,.3);click(35.6,.4);ding(35.65,88,.08);
whoosh(36.8,.3);thump(37.05,150,.12,.1);thump(37.2,170,.12,.1);whoosh(38,.18);thump(38.4,130,.25,.15);ding(38.75,79,.08);ding(38.87,84,.08,.3);
whoosh(41.3,.3);for(let i=0;i<8;i++)click(41.85+i*.12,.12);ding(42.7,76,.07);[0,1,2].forEach(i=>ding(43.03+i*.32,[79,83,86][i],.09,-.5+i*.2));ding(43.8,88,.06,.3);steps(42,45.4,11,.09,-.4);
whoosh(45.8,.35);engine(46.4,1.2,p=>1-p,.12);[46.7,47.3,47.9,48.5].forEach((t,i)=>ding(t,[76,79,84,88][i],.08,i*.2-.3));for(let i=0;i<5;i++)click(47.25+i*.08,.13);steps(47.7,49.4,8,.07,.2);
cover(50.1,.45);ding(50.5,72,.08);thump(50.97,60,.4,.4);for(let i=0;i<9;i++)ding(51.26+i*.16,[74,76,79,81,84,86,88,91,93][i],.05,Math.sin(i));[52.1,52.45,52.8].forEach(t=>thump(t,150,.18,.12));
cover(55.4,.5);for(let i=0;i<20;i++)ding(55.6+i*.085,72+[0,4,7,12,16][i%5]+(i>9?12:0),.028,Math.sin(i*2));thump(56.72,70,.35,.4);ding(56.75,84,.1);ding(57.95,88,.09);
[48,60,64,67,72,76].forEach((m,i)=>pluck(58.4+i*.03,m,.11,i/6-.4,1.5));
// 잔향
const comb=(x,d,f)=>{const o=new Float32Array(N),D=Math.floor(d*SR);let lp=0;for(let i=0;i<N;i++){const y=i>=D?o[i-D]:0;lp+=.45*(y-lp);o[i]=x[i]+lp*f}return o};
for(const[w,o,k]of[[wl,l,0],[wr,r,.0013]])for(const d of[.0297,.0371,.0411,.0437]){const c=comb(w,d+k,.8);for(let i=0;i<N;i++)o[i]+=c[i]*.13}
let pk=0;for(let i=0;i<N;i++){l[i]=Math.tanh(l[i]*1.5);r[i]=Math.tanh(r[i]*1.5);pk=Math.max(pk,Math.abs(l[i]),Math.abs(r[i]))}
const b=Buffer.alloc(44+N*4);b.write('RIFF',0);b.writeUInt32LE(36+N*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(SR,24);b.writeUInt32LE(SR*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++){const f=Math.min(1,(N-i)/(SR*.35))*.88/pk*32767;b.writeInt16LE(l[i]*f|0,44+i*4);b.writeInt16LE(r[i]*f|0,46+i*4)}fs.writeFileSync(process.argv[2],b);console.log('peak',pk)
