import test from 'node:test';
import assert from 'node:assert/strict';
import browse from '../api/browse.js';
import listing from '../api/listing-page.js';
import {readFileSync} from 'node:fs';
const id='24519fca-06b8-46c4-b1a1-d286316ac9ce';
const env={VITE_SUPABASE_URL:'https://example.invalid',VITE_SUPABASE_ANON_KEY:'test'};
const response=()=>({headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},send(s){this.body=s;return this},end(){return this}});
test('regional discovery includes uncategorized active items and listing HTML exposes image and region link',async()=>{
 const old=globalThis.fetch;try{globalThis.fetch=async url=>{const u=new URL(url);if(u.pathname==='/index.html')return new Response(readFileSync(new URL('../index.html',import.meta.url),'utf8'));assert.equal(u.searchParams.get('status'),'eq.active');assert.doesNotMatch(u.searchParams.get('select'),/!inner/);return Response.json([{id,title:'Test & item',description:'Actual description',price:100,city:'Accra',region:'Greater Accra',categories:null,listing_images:[{storage_path:'photo.jpg',sort_order:0}]}]);};let r=response();await browse({query:{kind:'region',value:'Greater Accra'}},r,env);assert.equal(r.code,200);assert.match(r.body,/Seller locations in this selection: Accra/);assert.ok(r.body.includes(id));r=response();await listing({query:{listing:id},headers:{}},r,env);assert.equal(r.code,200);assert.match(r.body,/<img src="https:\/\/example.invalid\/storage\/v1\/object\/public\/listing-images\/photo.jpg" alt="Test &amp; item"/);assert.match(r.body,/More listings in Greater Accra/);assert.doesNotMatch(r.body,/merk-adsense.js/);}finally{globalThis.fetch=old;}
});
