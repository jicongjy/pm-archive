// 진짜 스키마를 얹은 로컬 DB로 답하는 가짜 저장소. 본인 것만 규칙(RLS)도 그대로 탄다
const {spawnSync}=require('child_process');
const env={...process.env,PGHOST:process.env.HH_PG,PGPORT:'55432',PGUSER:'postgres',PGDATABASE:'hh',LC_ALL:'C',PGOPTIONS:'--client-min-messages=warning -c lc_messages=C'};
const lit=s=>s==null?'null':"'"+String(s).replace(/'/g,"''")+"'";
const run=(sql,uid)=>{const r=spawnSync('psql',['-qAtX','-v','ON_ERROR_STOP=1','-c',(uid?`set role authenticated;set request.jwt.claim.sub='${uid}';`:'')+sql],{env,encoding:'utf8'});if(r.status)return{err:(r.stderr||'').split('\n')[0]};return{out:r.stdout.trim()}};
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const session=uid=>{const exp=Math.floor(Date.now()/1000)+3600;return{access_token:b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub:uid,exp})+'.x',refresh_token:'r-'+uid,token_type:'bearer',expires_in:3600,expires_at:exp,user:{id:uid,email:'tester-'+uid.slice(-1)+'@example.test',aud:'authenticated',app_metadata:{},user_metadata:{},created_at:'2026-12-31T00:00:00Z'}}};
const st={who:null,deny:false,offline:false,slow:0,log:[]};
const user=uid=>run(`insert into auth.users values('${uid}') on conflict do nothing`);
async function attach(ctx){await ctx.route('https://mgbohpmevohvjyyfegeg.supabase.co/**',async r=>{
 const q=r.request(),u=new URL(q.url()),m=q.method(),P=u.pathname,cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
 if(st.slow&&m==='DELETE')await new Promise(z=>setTimeout(z,st.slow));
 if(st.offline)return r.abort('internetdisconnected');
 if(m==='OPTIONS')return r.fulfill({status:200,headers:cors});
 const J=(s,b)=>r.fulfill({status:s,headers:{...cors,'content-type':'application/json'},body:b===undefined?'':typeof b==='string'?b:JSON.stringify(b)});
 if(P==='/auth/v1/authorize'){const to=new URL(u.searchParams.get('redirect_to'));if(u.searchParams.get('code_challenge')===null)throw new Error('no pkce');if(st.deny)to.search='?error=access_denied&error_description=x';else{user(st.who);to.searchParams.set('code','CODE-'+st.who)}return r.fulfill({status:302,headers:{location:to.href}})}
 if(P==='/auth/v1/token'){const b=q.postDataJSON();if(u.searchParams.get('grant_type')==='pkce'){if(!b.code_verifier)return J(400,{msg:'no verifier'});return J(200,session(b.auth_code.slice(5)))}return J(200,session(b.refresh_token.slice(2)))}
 if(P==='/auth/v1/logout')return J(204);
 const tok=(q.headers().authorization||'').split('.')[1];let uid=null;try{uid=JSON.parse(Buffer.from(tok,'base64url')).sub}catch(e){}
 if(!uid)return J(401,{message:'permission denied'});st.log.push(m+' '+P);
 const eq=k=>(u.searchParams.get(k)||'').replace(/^eq\./,''),A=(x,ok=200)=>x.err?J(400,{message:x.err.replace(/^ERROR:\s*/,''),code:'P0001'}):J(ok,x.out||'[]');
 const w=k=>`select coalesce(json_agg(x),'[]') from (${k}) x`;
 if(P==='/rest/v1/profiles'&&m==='GET')return A(run(w(`select id,age_confirmed_at,terms_agreed_at from public.profiles where id=${lit(eq('id'))}`),uid));
 if(P==='/rest/v1/profiles'&&m==='PATCH'){const b=q.postDataJSON();return A(run(`with u as (update public.profiles set ${Object.keys(b).map(k=>k+'='+lit(b[k])).join(',')} where id=${lit(eq('id'))} returning id) select coalesce(json_agg(u),'[]') from u`,uid))}
 if(P==='/rest/v1/saved_places'){if(m==='GET')return A(run(w('select place_id from public.saved_places'),uid));
  if(m==='POST')return A(run(q.postDataJSON().length?'insert into public.saved_places(place_id) values '+q.postDataJSON().map(x=>`(${lit(x.place_id)})`).join(',')+' on conflict (user_id,place_id) do nothing':'select 1',uid),201);
  const l=u.searchParams.get('place_id');return A(run(`delete from public.saved_places where user_id=${lit(eq('user_id'))}`+(l?` and place_id in (${l.replace(/^in\.\(|\)$/g,'').split(',').map(x=>lit(x.replace(/"/g,''))).join(',')})`:''),uid))}
 if(P==='/rest/v1/trips'){if(m==='GET')return A(run(w(`select t.id,name,start_date,day_count,selected_plan,extra,saved_at,(select coalesce(json_agg(p),'[]') from (select slot,extra,(select coalesce(json_agg(i),'[]') from (select day_no,start_min,duration_min,kind,place_id,custom_name,details from public.plan_items where plan_id=pp.id) i) plan_items from public.plans pp where trip_id=t.id) p) plans from public.trips t order by created_at`),uid));
  return A(run(`delete from public.trips where user_id=${lit(eq('user_id'))}`+(u.searchParams.get('id')?` and id=${lit(eq('id'))}`:''),uid))}
 if(P==='/rest/v1/rpc/save_trip')return A(run(`select to_json(public.save_trip(${lit(JSON.stringify(q.postDataJSON().t))}))`,uid));
 if(P==='/rest/v1/rpc/delete_my_account')return A(run('select public.delete_my_account()',uid),204);
 J(404,{message:'?'+m+P})})}
module.exports={run,st,user,attach};
