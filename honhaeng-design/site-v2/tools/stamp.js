// 화면 파일 주소 뒤에 내용 지문을 붙인다. 파일이 바뀌면 주소가 바뀌어 휴대폰이 예전 파일을 쓰지 않는다. 실행: node tools/stamp.js
const fs=require('fs'),path=require('path'),crypto=require('crypto'),root=path.dirname(__dirname),pages=['index.html','license.html','privacy.html'].map(f=>path.join(root,f));
for(const page of pages){const html=fs.readFileSync(page,'utf8').replace(/((?:src|href)=")([\w-]+\.(?:js|css))(?:\?v=\w+)?"/g,(m,a,f)=>fs.existsSync(path.join(root,f))?a+f+'?v='+crypto.createHash('sha1').update(fs.readFileSync(path.join(root,f))).digest('hex').slice(0,8)+'"':m);
fs.writeFileSync(page,html)}
