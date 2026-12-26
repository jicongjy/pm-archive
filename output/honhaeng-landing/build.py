# page.html + 글꼴 + 프로토타입 사본으로 랜딩 화면을 만든다.  python3 build.py
import base64, os, subprocess, tempfile
H = os.path.dirname(os.path.abspath(__file__))
read = lambda p: open(p, encoding='utf-8').read()
page = read(f'{H}/page.html')
tmp = tempfile.mkdtemp()
open(f'{tmp}/c.txt', 'w', encoding='utf-8').write(''.join(sorted(set(page + '재생멈춤0123456789'))))
face = ''
for w, n in ((500, 'Medium'), (700, 'Bold')):
    out = f'{tmp}/{n}.woff'
    subprocess.run(['python3', '-m', 'fontTools.subset', os.path.expanduser(f'~/Library/Fonts/Pretendard-{n}.otf'),
                    f'--text-file={tmp}/c.txt', f'--output-file={out}', '--flavor=woff'], check=True)
    face += f"@font-face{{font-family:HH;font-weight:{w};src:url(data:font/woff;base64,{base64.b64encode(open(out,'rb').read()).decode()})}}"
open(f'{H}/index.html', 'w', encoding='utf-8').write(page.replace('/*FONT*/', face))

# 프로토타입 원본은 그대로 두고, 주소 뒤의 #이름 으로 화면을 여는 사본을 만든다
src = read(f'{H}/../../docs/261222_혼행_와이어프레임_정보정리_홍지영.html')
add = '''
<a href="index.html" style="position:fixed;left:12px;bottom:12px;z-index:9999;background:#fff;color:#161616;border:1.5px solid #161616;border-radius:999px;padding:11px 18px;font:700 14px sans-serif;text-decoration:none">소개로 돌아가기</a>
<script>
addEventListener('load',function(){
  var v=location.hash.slice(1); if(!v) return;
  var b=document.querySelector('[data-go="'+v+'"]'); if(b) b.click();
  if(location.search==='?shot'){
    setTimeout(function(){[].slice.call(document.querySelectorAll('button,a,[role=button],span')).forEach(function(x){ if(x.textContent.trim()==='건너뛰기') x.click() })},600);
    document.querySelector('a[href="index.html"]').remove();
  }
  scrollTo(0,0);
});
</script>
'''
i = src.rfind('</body>')
open(f'{H}/demo.html', 'w', encoding='utf-8').write(src[:i] + add + src[i:] if i >= 0 else src + add)
