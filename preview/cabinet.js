'use strict';
const $=s=>document.querySelector(s);
const types=['tracks','artists'], jackets=['moon','botanical','window','dunes','pier','cloud','mountains','wave'];
const ranges={short_term:'4 weeks',medium_term:'6 months',long_term:'1 year'};
let range='medium_term', revision=0, live=false, selected=null, animation=null;
function node(tag,cls,value){const n=document.createElement(tag);if(cls)n.className=cls;if(value)n.textContent=value;return n}
function imageFor(item){return item.imageURL || ('../assets/sleeves/jacket-'+item.jacket+'.webp')}
function setArt(img,item){
 img.classList.toggle('official',!!item.imageURL);
 img.onerror=item.imageURL ? ()=>{img.onerror=null;img.classList.remove('official');img.src='../assets/sleeves/jacket-'+item.jacket+'.webp'} : null;
 img.src=imageFor(item);
}
function hash(id){let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;return h}
const exampleNames=['Moon over water','Pressed flowers','Window light','Plum dunes','The old pier','Blue hour','Fog line','Whitewater','Last light','Paper moon','Silver coast','Pine shade'];
function demo(kind,offset){
 const shift={short_term:3,medium_term:0,long_term:6}[range],total=12;
 const rows=Array.from({length:total},(_,i)=>{const num=(i+shift+(kind==='artists'?3:0))%total;
 return {id:kind+num,rank:i+1,type:kind,name:kind==='tracks'?exampleNames[num]:'Studio artist '+String(num+1).padStart(2,'0'),artist:'',jacket:jackets[num%8],url:null}});
 return {items:rows.slice(offset,offset+8),next:offset+8<total?offset+8:null};
}
function choose(item,animate=true){
 selected=item;setArt($('#jacket-image'),item);$('#selected').textContent=item.name;$('#artist').textContent=item.artist;
 $('#meta').textContent=(live?'Spotify':'Example')+' · '+(item.type==='artists'?'artist':'track')+' '+item.rank+' · '+ranges[range];
 const a=$('#out');a.hidden=!item.url;if(item.url)a.href=item.url;else a.removeAttribute('href');
 document.querySelectorAll('.jacket').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===item.id&&b.dataset.type===item.type)));
 animation?.cancel();
 if(animate)$('.hero-object').classList.add('pulled');
 if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   animation=$('.spin').animate([{transform:'rotate(0deg)'},{transform:'rotate(150deg)'}],{duration:640,easing:'ease-out'});
 }
 $('#message').textContent=(item.type==='tracks'?'Track':'Artist')+' '+item.rank+' selected · '+item.name;
}
async function pageFor(kind,offset){
 if(!live)return demo(kind,offset);
 const u='/api/shelf?'+new URLSearchParams({kind,range,offset:String(offset)});
 const resp=await fetch(u);const body=await resp.json();
 if(!resp.ok)throw new Error(body.error+(resp.headers.get('retry-after')?' Retry in '+resp.headers.get('retry-after')+'s.':''));
 body.items=body.items.map(item=>({...item,jacket:jackets[hash(item.id)%jackets.length]}));return body;
}
function rack(kind,rev){
 const wrap=node('section','rack'),title=node('h2','',kind==='tracks'?'Top tracks':'Top artists'),rail=node('div','rail'),arrows=node('div','arrows');
 rail.setAttribute('aria-label',title.textContent);wrap.append(title,rail,arrows);
 for(const [dir,label] of [[-1,'←'],[1,'→']]){const b=node('button','',label);b.setAttribute('aria-label',(dir<0?'Previous ':'Next ')+title.textContent.toLowerCase());b.onclick=()=>rail.scrollBy({left:dir*rail.clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});arrows.append(b)}
 let busy=false;const seen=new Set();
 async function load(offset=0){
  if(busy)return;busy=true;rail.querySelector('.more')?.remove();rail.querySelector('.status')?.remove();rail.setAttribute('aria-busy','true');
  try{
   const result=await pageFor(kind,offset);if(rev!==revision)return;
   for(const it of result.items){
    if(seen.has(it.id))continue;seen.add(it.id);
    const btn=node('button','jacket'),img=node('img'),txt=node('span','caption',String(it.rank).padStart(2,'0')+' · '+it.name);
    img.alt='';setArt(img,it);img.loading='lazy';btn.dataset.id=it.id;btn.dataset.type=it.type;btn.setAttribute('aria-pressed','false');btn.append(img,txt);btn.onclick=()=>choose(it);rail.append(btn);
    if(!selected&&(kind==='tracks'||document.querySelector('.rack .empty')))choose(it,false);
   }
   if(!seen.size){const empty=node('p','status empty','No '+kind+' returned for this window.');rail.append(empty);
    if(!selected)document.querySelector('.rack:nth-child(2) .jacket')?.click();}
   if(result.next!==null){const more=node('button','more','More '+kind);more.onclick=()=>load(result.next);rail.append(more)}
  }catch(e){if(rev!==revision)return;const note=node('p','status',e.message+' ');const retry=node('button','','Retry');retry.onclick=()=>load(offset);note.append(retry);rail.append(note)}
  finally{busy=false;rail.removeAttribute('aria-busy')}
 }
 return {wrap,load};
}
async function draw(){
 const rev=++revision;selected=null;animation?.cancel();$('.hero-object').classList.remove('pulled');
 setArt($('#jacket-image'),{jacket:'moon'});$('#selected').textContent='Choose a record';$('#artist').textContent='';$('#meta').textContent=ranges[range];$('#out').hidden=true;$('#message').textContent='';
 $('#racks').replaceChildren();const rs=types.map(k=>rack(k,rev));$('#racks').append(...rs.map(r=>r.wrap));await Promise.all(rs.map(r=>r.load()));
 if(rev===revision&&!selected)$('#racks .jacket')?.click();
}
$('#ranges').onclick=e=>{const key=e.target.dataset.range;if(!key||key===range)return;range=key;$('#ranges').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.range===range)));draw()};
(async()=>{
 if(location.protocol.startsWith('http')){
  try{const res=await fetch('/api/status');if(res.ok){const info=await res.json();live=!!info.connected;
   if(info.configured){$('#auth').hidden=false;$('#auth').action=live?'/auth/disconnect':'/auth/start';$('#auth-button').textContent=live?'Disconnect Spotify':'Connect Spotify'}
  }}catch{}
 }
 if(live){$('#mode').textContent='Private Spotify preview · local to this browser';$('#brand').src='https://developer-assets.spotifycdn.com/images/guidelines/design/full-logo-framed.svg';$('#brand').hidden=false}
 else if(new URLSearchParams(location.search).get('connection')==='declined')$('#mode').textContent='Connection declined · example collection';
 draw();
})();
