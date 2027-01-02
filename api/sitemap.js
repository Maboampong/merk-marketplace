import {MIN_BROWSE_ITEMS} from '../src/lib/contentQuality.js';
import {canonicalCategory} from '../src/lib/categoryAliases.js';
import {browsePath,regions} from './browse.js';
const base='https://www.merkmarketplace.com';
const fixed=['/','/download','/legal/terms.html','/legal/privacy.html','/legal/cookies.html','/legal/copyright.html','/legal/listing-rules.html','/guides/','/guides/used-laptops.html','/guides/product-photography.html','/guides/pricing-used-goods.html','/guides/used-phones.html','/guides/used-cars.html','/guides/safe-payments.html','/guides/selling-guide.html','/guides/home-appliances.html','/guides/renting-property.html','/help/faq.html','/help/about.html','/help/contact.html','/help/safety.html'];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export default async function handler(req,res,env=process.env){
 if(req.method&&!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return res.status(405).end();}
 try{
 const url=env.VITE_SUPABASE_URL, key=env.VITE_SUPABASE_ANON_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)throw Error('Missing public database configuration');
 let ids=[],dates=new Map(),cursor='',areas=new Map(),categories=new Map();
 while(ids.length<49990){const q=new URL('/rest/v1/listings',url);q.searchParams.set('select','id,region,created_at,updated_at,categories(name)');q.searchParams.set('status','eq.active');q.searchParams.set('order','id.asc');q.searchParams.set('limit','500');if(cursor)q.searchParams.set('id','gt.'+cursor);const r=await fetch(q,{headers:{apikey:key},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Database request failed');const rows=await r.json();if(!Array.isArray(rows))throw Error('Invalid database response');if(!rows.length)break;for(const row of rows){if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(row.id)){ids.push(row.id);const d=row.updated_at||row.created_at;if(d&&Number.isFinite(Date.parse(d)))dates.set('/?listing='+encodeURIComponent(row.id),new Date(d).toISOString());}if(regions.includes(row.region))areas.set(row.region,(areas.get(row.region)||0)+1);if(row.categories?.name){const c=canonicalCategory(row.categories.name);categories.set(c,(categories.get(c)||0)+1)};}const next=rows.at(-1).id;if(next===cursor)throw Error('Pagination failed');cursor=next;}
 const extra=[...(ids.length>=MIN_BROWSE_ITEMS?['/browse']:[]),...[...areas].filter(([,n])=>n>=MIN_BROWSE_ITEMS).map(([v])=>browsePath('region',v)),...[...categories].filter(([,n])=>n>=MIN_BROWSE_ITEMS).map(([v])=>browsePath('category',v))];
 const paths=[...fixed,...extra,...ids.slice(0,Math.max(0,50000-fixed.length-extra.length)).map(id=>'/?listing='+encodeURIComponent(id))];
 res.setHeader('Content-Type','application/xml; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=300');res.status(200).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(paths)].map(p=>'<url><loc>'+escape(base+p)+'</loc>'+(dates.has(p)?'<lastmod>'+dates.get(p)+'</lastmod>':'')+'</url>').join('')+'</urlset>');
 }catch(e){res.setHeader('Cache-Control','no-store');res.status(503).send('Sitemap temporarily unavailable');}
}
