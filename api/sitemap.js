import {canonicalCategory} from '../src/lib/categoryAliases.js';
import {browsePath,regions} from './browse.js';
const base='https://www.merkmarketplace.com';
const fixed=['/','/download','/legal/terms.html','/legal/privacy.html','/legal/cookies.html','/legal/copyright.html','/legal/listing-rules.html','/guides/','/guides/used-phones.html','/guides/used-cars.html','/guides/safe-payments.html','/guides/selling-guide.html','/guides/home-appliances.html','/guides/renting-property.html','/help/faq.html','/help/about.html','/help/contact.html','/help/safety.html'];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export default async function handler(req,res,env=process.env){
 try{
 const url=env.VITE_SUPABASE_URL, key=env.VITE_SUPABASE_ANON_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)throw Error('Missing public database configuration');
 let ids=[],cursor='',areas=new Set(),categories=new Set();
 while(ids.length<49990){const q=new URL('/rest/v1/listings',url);q.searchParams.set('select','id,region,categories(name)');q.searchParams.set('status','eq.active');q.searchParams.set('order','id.asc');q.searchParams.set('limit','500');if(cursor)q.searchParams.set('id','gt.'+cursor);const r=await fetch(q,{headers:{apikey:key},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Database request failed');const rows=await r.json();if(!rows.length)break;for(const row of rows){if(/^[0-9a-f-]{36}$/i.test(row.id))ids.push(row.id);if(regions.includes(row.region))areas.add(row.region);if(row.categories?.name)categories.add(canonicalCategory(row.categories.name));}const next=rows.at(-1).id;if(next===cursor)throw Error('Pagination failed');cursor=next;}
 const extra=['/browse',...[...areas].map(v=>browsePath('region',v)),...[...categories].map(v=>browsePath('category',v))];
 const paths=[...fixed,...extra,...ids.slice(0,Math.max(0,50000-fixed.length-extra.length)).map(id=>'/?listing='+encodeURIComponent(id))];
 res.setHeader('Content-Type','application/xml; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=300');res.status(200).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+escape(base+p)+'</loc></url>').join('')+'</urlset>');
 }catch(e){res.setHeader('Cache-Control','no-store');res.status(503).send('Sitemap temporarily unavailable');}
}
