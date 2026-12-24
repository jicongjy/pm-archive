# scenes.js, 글꼴, 사진, 소리를 HTML 파일 하나로 합친다
import base64,os,subprocess,tempfile
H=os.path.dirname(os.path.abspath(__file__));b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
js=open(H+'/scenes.js',encoding='utf-8').read();chars=''.join(sorted(set(js+'재생 멈춤처음부터 0123456789:/')))
face='';tmp=tempfile.mkdtemp();open(tmp+'/c.txt','w',encoding='utf-8').write(chars)
for w,n in((500,'Medium'),(600,'SemiBold'),(700,'Bold'),(800,'ExtraBold')):
    o=f'{tmp}/{n}.woff';subprocess.run(['python3','-m','fontTools.subset',os.path.expanduser(f'~/Library/Fonts/Pretendard-{n}.otf'),f'--text-file={tmp}/c.txt',f'--output-file={o}','--flavor=woff','--layout-features=*'],check=True)
    face+=f"@font-face{{font-family:PV;font-weight:{w};src:url(data:font/woff;base64,{b(o)})}}"
a=H+'/sound.m4a';au=f'<audio id="a" preload="auto" src="data:audio/mp4;base64,{b(a)}"></audio>' if os.path.exists(a) else ''
html=f'''<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>혼행 소개 영상</title><style>{face}
html,body{{margin:0;height:100%;background:#15170F}}body{{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:PV,sans-serif}}
canvas{{display:block;width:min(100vw,calc((100vh - 70px)*16/9));height:auto}}#u{{display:flex;gap:14px;align-items:center;color:#F6F5F0}}button{{font:700 16px PV;border:0;border-radius:22px;padding:11px 22px;background:#BCFD93;color:#15170F;cursor:pointer}}input{{width:min(50vw,520px);accent-color:#BCFD93}}</style></head>
<body><canvas id="c"></canvas><div id="u"><button id="p">재생</button><input id="r" type="range" min="0" max="60" step="0.01" value="0" aria-label="영상 위치"></div>{au}
<script>const ASSET={{{','.join(f'{n}:"data:image/jpeg;base64,{b(H+"/"+n+".jpg")}"' for n in ("leaf","wall","red","blue","green"))}}};
{js}
const A=document.getElementById('a'),P=document.getElementById('p'),RG=document.getElementById('r');let play=false,base=0,t0=0;
const now=()=>play?(A?A.currentTime:base+(performance.now()-t0)/1000):base;
function stop(){{base=now();play=false;A&&A.pause();P.textContent='재생'}}
function tick(){{if(!play)return;const t=now();if(t>=DUR-.04){{stop();return}}draw(t);RG.value=t;requestAnimationFrame(tick)}}
P.onclick=async()=>{{if(play)return stop();if(base>=DUR-.1)base=0;if(A){{A.currentTime=base;await A.play()}}t0=performance.now();play=true;P.textContent='멈춤';tick()}};
RG.oninput=()=>{{base=+RG.value;if(A)A.currentTime=base;t0=performance.now();draw(base)}};
load();</script></body></html>'''
out=H+'/../261223_혼행_소개영상_홍지영_4.html';open(out,'w',encoding='utf-8').write(html);print(os.path.getsize(out))
