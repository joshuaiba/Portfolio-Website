import http from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {fetchShelf, ProviderError, validate} from './provider.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const port=Number(process.env.PORT||8787), origin='http://127.0.0.1:'+port, callback=origin+'/auth/callback';
const client=process.env.SPOTIFY_CLIENT_ID, sessions=new Map();
const random=()=>randomBytes(36).toString('base64url');
async function exchange(fields) {
  const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({client_id:client,...fields}),signal:AbortSignal.timeout(15000)});
  if (!r.ok) throw new ProviderError(r.status===400?401:r.status,'Authorize Spotify again.',r.headers.get('retry-after'));
  const t=await r.json();
  if (!t.access_token) throw new ProviderError(502,'Spotify returned an incomplete token.');
  return t;
}
function install(s,t) {
  s.access=t.access_token;s.refresh=t.refresh_token||s.refresh;s.expires=Date.now()+1000*t.expires_in;
}
async function refresh(s) {
  if (!s.pending) s.pending=exchange({grant_type:'refresh_token',refresh_token:s.refresh})
    .then(t=>install(s,t)).finally(()=>{s.pending=null});
  await s.pending;
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.json':'application/json'};
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
  function send(code,value){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(value))}
  function go(url){res.writeHead(302,{Location:url});res.end()}
  if(req.headers.host!==new URL(origin).host) return send(403,{error:'Loopback host required.'});
  const u=new URL(req.url,origin), route=u.pathname;
  const sid=(req.headers.cookie||'').match(/(?:^|; *)board_session=([a-zA-Z0-9_-]+)/)?.[1];
  const s=sessions.get(sid);
  try{
    if(req.method==='POST'&&req.headers.origin!==origin) return send(403,{error:'Origin mismatch.'});
    if(route==='/auth/start'&&req.method==='POST'){
      if(!client) return send(400,{error:'Set SPOTIFY_CLIENT_ID before starting the local server.'});
      if(sid)sessions.delete(sid);
      const id=random(),state=random(),verifier=random();sessions.set(id,{state,verifier,issued:Date.now()});
      res.setHeader('Set-Cookie','board_session='+id+'; HttpOnly; SameSite=Lax; Path=/');
      const auth=new URL('https://accounts.spotify.com/authorize');
      auth.search=new URLSearchParams({response_type:'code',client_id:client,redirect_uri:callback,scope:'user-top-read',state,
        code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')});
      return go(auth.href);
    }
    if(route==='/auth/callback'&&req.method==='GET'){
      if(!s?.state||s.state!==u.searchParams.get('state')||Date.now()-s.issued>600000) return send(400,{error:'Authorization expired or state did not match. Return to the cabinet and reconnect.'});
      const verifier=s.verifier;delete s.verifier;delete s.state;
      if(!u.searchParams.get('code'))return go('/preview/index.html?connection=declined');
      install(s,await exchange({grant_type:'authorization_code',code:u.searchParams.get('code'),redirect_uri:callback,code_verifier:verifier}));
      return go('/preview/index.html');
    }
    if(route==='/auth/disconnect'&&req.method==='POST'){
      sessions.delete(sid);res.setHeader('Set-Cookie','board_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');return go('/preview/index.html');
    }
    if(req.method!=='GET')return send(405,{error:'Method unavailable.'});
    if(route==='/api/status')return send(200,{configured:!!client,connected:!!s?.refresh});
    if(route==='/api/shelf'){
      if(!s?.refresh)return send(401,{error:'Connect your Spotify account.'});
      const kind=u.searchParams.get('kind'),range=u.searchParams.get('range'),offset=Number(u.searchParams.get('offset')||0);
      if(!validate(kind,range,offset))return send(400,{error:'Invalid shelf request.'});
      if(Date.now()>s.expires-30000)await refresh(s);
      let page;
      try {page=await fetchShelf(s.access,kind,range,offset)}
      catch(e){if(e.status!==401)throw e;await refresh(s);page=await fetchShelf(s.access,kind,range,offset)}
      if(sessions.get(sid)!==s)return send(401,{error:'Disconnected.'});
      return send(200,page);
    }
    if(route==='/')return go('/preview/index.html');
    const allowed=/^\/(preview\/[\w.-]+|build\/motion\.css|assets\/(props|sleeves|surfaces|media)\/[\w-]+\.webp)$/;
    if(!allowed.test(route))return send(404,{error:'Unknown file.'});
    const ext=path.extname(route);if(!types[ext])return send(404,{error:'Unknown file.'});
    const bytes=await readFile(path.join(root,route));res.writeHead(200,{'Content-Type':types[ext]});res.end(bytes);
  }catch(e){
    const status=e instanceof ProviderError?e.status:e.code==='ENOENT'?404:502;
    if(e.retryAfter)res.setHeader('Retry-After',e.retryAfter);
    if(status===401&&s){delete s.access;delete s.refresh}
    send(status,{error:status===429?'Spotify rate limit. Retry after the indicated delay.':status===403?'Check app eligibility and the owner’s Spotify allowlist.':e instanceof ProviderError?e.message:'Request could not be completed.'});
  }
});
server.listen(port,'127.0.0.1',()=>console.log('Listening room: '+origin+'/'));
