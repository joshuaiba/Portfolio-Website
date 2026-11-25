import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchShelf} from './provider.mjs';
test('retains provider order, rank, range and next page',async()=>{
 const page=await fetchShelf('fixture','tracks','long_term',50,async (url,init)=>{
   assert.equal(url.searchParams.get('limit'),'50');assert.equal(init.headers.Authorization,'Bearer fixture');
   return Response.json({items:[{id:'abc',name:'Example',artists:[{name:'Fixture'}],external_urls:{spotify:'https://open.spotify.com/track/abc'}}],next:'https://api.spotify.com/v1/me/top/tracks?offset=100'});});
 assert.equal(page.items[0].rank,51);assert.equal(page.next,100);assert.equal(page.items[0].artist,'Fixture');
});
test('empty artists and final page',async()=>assert.deepEqual((await fetchShelf('x','artists','short_term',0,async()=>Response.json({items:[],next:null}))).items,[]));
test('backwards continuation stops',async()=>assert.equal((await fetchShelf('x','artists','medium_term',50,async()=>Response.json({items:[],next:'https://api.spotify.com/v1/me/top/artists?offset=0'}))).next,null));
test('rate limit keeps Retry-After',async()=>await assert.rejects(()=>fetchShelf('x','tracks','short_term',0,async()=>new Response('',{status:429,headers:{'Retry-After':'60'}})),e=>e.status===429&&e.retryAfter==='60'));
test('reject unknown range',async()=>await assert.rejects(()=>fetchShelf('x','tracks','lifetime'),e=>e.status===400));
test('track and artist sleeves use their respective original art',async()=>{
 for (const kind of ['tracks','artists']){
   const image='https://i.scdn.co/image/example';
   const item={id:'a',name:'example',...(kind==='tracks'?{album:{images:[{url:image}]}}:{images:[{url:image}]})};
   const page=await fetchShelf('x',kind,'medium_term',0,async()=>Response.json({items:[item],next:null}));
   assert.equal(page.items[0].imageURL,image);
 }
});
