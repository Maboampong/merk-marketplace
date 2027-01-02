import {qualityFlags} from '../src/lib/contentQuality.js';
import {canonicalCategory} from '../src/lib/categoryAliases.js';
import {browsePath,regions} from './browse.js';
import {unpack} from '../src/lib/listingQuality.js';
const base='https://www.merkmarketplace.com';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Standalone error document: no SPA hydration, ads, analytics or external assets.
const unavailableHtml=`<!doctype html>
<html lang="en-GH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, follow"><meta name="theme-color" content="#101820"><title>Listing unavailable | MERK</title><style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#101820;font:16px/1.6 Arial,Helvetica,sans-serif}header{background:#101820;padding:20px 24px}header a{color:white;font-weight:800;text-decoration:none;font-size:22px}header span{color:#e4b73c}main{max-width:620px;margin:0 auto;padding:clamp(48px,12vh,120px) 24px;text-align:center}h1{font-size:clamp(26px,5vw,36px);line-height:1.2}p{color:#505b65}.symbol{display:grid;place-items:center;margin:auto;width:76px;height:76px;border-radius:50%;background:#f1f3f5}.home{display:inline-block;background:#101820;color:white;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:600;margin:16px 0}.browse{display:block;color:#705600}a:focus-visible{outline:3px solid #b98c15;outline-offset:4px}
</style></head><body><header><a href="/" aria-label="MERK home">MERK<span>.</span></a></header><main><div class="symbol" aria-hidden="true"><svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg></div><h1>Listing no longer available</h1><p>This listing may have been sold, removed or is no longer available on MERK Marketplace.</p><p>Discover other listings from sellers across Ghana.</p><a class="home" href="/">Back to Home</a><a class="browse" href="/browse">Browse other listings</a></main></body></html>`;
export default async function handler(req,res,env=process.env){
 res.setHeader('Cache-Control','no-store');
 if(req.method&&!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return res.status(405).end();}
 const id=typeof req.query.listing==='string'?req.query.listing:'';
 // Defensive fallback if the legacy rewrite is bypassed. Preserve listing routes.
 if(!Object.hasOwn(req.query,'listing') && req.query.page==='explore'){
  res.setHeader('Location',base+'/');
  return res.status(308).end();
 }
 const host=String(req.headers.host||'');
 const origin=host==='www.merkmarketplace.com'||host==='merkmarketplace.com'?`https://${host}`:env.VERCEL_URL?`https://${env.VERCEL_URL}`:base;
 try{
 let status=200, row=null;
 if(Object.hasOwn(req.query,'listing')){if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))status=404;else{
 const key=env.VITE_SUPABASE_ANON_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY;
 if(!key||!env.VITE_SUPABASE_URL)throw Error('Database configuration missing');
 const url=new URL('/rest/v1/listings',env.VITE_SUPABASE_URL);url.searchParams.set('select','id,title,description,price,currency,city,region,condition,listing_images(storage_path,sort_order)');url.searchParams.set('id','eq.'+id);url.searchParams.set('status','eq.active');
 const r=await fetch(url,{headers:{apikey:key},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Database unavailable');const rows=await r.json();if(!Array.isArray(rows))throw Error('Invalid database response');row=rows[0];if(!row)status=404;
 }}
 if(status===404){res.setHeader('X-Robots-Tag','noindex, follow');res.setHeader('Content-Type','text/html; charset=utf-8');return res.status(404).send(unavailableHtml);}
 const template=await (req.getTemplate ? req.getTemplate() : fetch(origin+'/index.html',{signal:AbortSignal.timeout(8000)}));if(!template.ok)throw Error('HTML unavailable');let html=await template.text();
 const social=req.query.social==='1';
 const filteredSearch=!id&&req.query.page==='search'&&!req.query.q;
 const cat=typeof req.query.category==='string'&&req.query.category!=='All categories'?canonicalCategory(req.query.category):'';
 const region=typeof req.query.region==='string'&&regions.includes(req.query.region)?req.query.region:'';
 const canonical=status===404?null:row?base+'/?listing='+encodeURIComponent(row.id):filteredSearch&&cat&&!region?base+browsePath('category',cat):filteredSearch&&region&&!cat?base+browsePath('region',region):base+'/';
 // Keep alternate share URLs out of the index without breaking social previews.
 const privateRoute=Boolean(req.query.panel||req.query.tab||['account','messages'].includes(req.query.page));
 const indexable=Boolean(row&&!social&&!privateRoute);
 // Never emit homepage structured data on listing or excluded routes.
 html=html.replace(/<script type="application\/ld\+json">[^]*?<\/script>/gi,'');
 if(indexable&&Object.keys(req.query).length===1)res.setHeader('Cache-Control','public, s-maxage=60');
 const details=unpack(row?.description||'');
 const primaryImage=[...(row?.listing_images||[])].sort((a,b)=>a.sort_order-b.sort_order)[0];
 const visiblePhoto=primaryImage?.storage_path?new URL('/storage/v1/object/public/listing-images/'+primaryImage.storage_path.split('/').map(encodeURIComponent).join('/'),env.VITE_SUPABASE_URL).href:'';
 const title=row?`${row.title} in ${row.city||row.region||'Ghana'} | MERK`:status===404?'Listing unavailable | MERK':'MERK Marketplace Ghana | Buy & Sell Online for Free';
 const desc=row?[row.title, row.city||row.region, row.condition?.replaceAll('_',' '), `GH₵ ${row.price}`, details.body].filter(Boolean).join(' · ').replace(/\s+/g,' ').slice(0,155):'Buy and sell across Ghana on MERK Marketplace.';
 html=html.replace(/<title>[^]*?<\/title>/i,()=>`<title>${esc(title)}</title>`).replace(/<link rel="canonical"[^>]*>/i,()=>canonical?`<link rel="canonical" href="${esc(canonical)}"/>`:'').replace(/<meta name="robots"[^>]*>/i,()=>`<meta name="robots" content="${indexable?'index, follow':'noindex, follow'}"/>`);
 for(const [attr,name,value] of [['name','description',desc],['property','og:title',title],['property','og:description',desc],['property','og:url',row&&social?base+'/share/'+encodeURIComponent(row.id):canonical],['name','twitter:title',title],['name','twitter:description',desc]])html=html.replace(new RegExp(`<meta ${attr}="${name}"[^>]*>`,'i'),()=>`<meta ${attr}="${name}" content="${esc(value)}"/>`);
 // Remove homepage image metadata (including its incorrect fixed dimensions).
 if(id || Object.hasOwn(req.query,'listing')){
  html=html.replace(/<meta\s+property="og:image(?::[^" ]+)?"[^>]*>/gi,'').replace(/<meta\s+name="twitter:image"[^>]*>/gi,'');
  if(row){
   const primary=[...(row.listing_images||[])].sort((a,b)=>a.sort_order-b.sort_order)[0];
   const photo=primary?.storage_path ? new URL('/storage/v1/object/public/listing-images/'+primary.storage_path.split('/').map(encodeURIComponent).join('/'),env.VITE_SUPABASE_URL).href : '';
   const socialTitle=`${row.title} – GH₵ ${Number(row.price).toLocaleString('en-GH')}`;
   const socialDesc=[row.city,row.region,row.condition?.replaceAll('_',' '),`${row.listing_images?.length||0} photos`,'View listing on MERK Marketplace'].filter(Boolean).join(' · ');
   for(const [attr,name,value] of [['property','og:title',socialTitle],['property','og:description',socialDesc],['name','twitter:title',socialTitle],['name','twitter:description',socialDesc],['name','twitter:card',photo?'summary_large_image':'summary']])html=html.replace(new RegExp(`<meta ${attr}="${name}"[^>]*>`,'i'),()=>`<meta ${attr}="${name}" content="${esc(value)}"/>`);
   if(indexable && photo && Number.isFinite(Number(row.price)) && Number(row.price)>0 && row.price!=null){
    const product={"@context":"https://schema.org","@type":"Product",name:row.title,description:details.body||row.title,image:[photo],url:canonical,offers:{"@type":"Offer",url:canonical,price:Number(row.price),priceCurrency:row.currency||'GHS',availability:"https://schema.org/InStock"}};
    const condition={brand_new:'NewCondition',like_new:'UsedCondition',used:'UsedCondition',refurbished:'RefurbishedCondition'}[row.condition];
    if(condition)product.offers.itemCondition='https://schema.org/'+condition;
    html=html.replace('</head>',()=>`<script type="application/ld+json">${JSON.stringify(product).replace(/</g,'\\u003c')}</script></head>`);
   }
   if(photo)html=html.replace('</head>',()=>`<meta property="og:image" content="${esc(photo)}"/><meta property="og:image:secure_url" content="${esc(photo)}"/><meta property="og:image:alt" content="${esc(row.title)}"/><meta name="twitter:image" content="${esc(photo)}"/></head>`);
  }
 }
 if(row&&social)html=html.replace('</head>',()=>`<script>history.replaceState(null,'',${JSON.stringify('/?listing='+encodeURIComponent(row.id))});</script></head>`);
 if(!row)html=html.replace(/<div id="root">[^]*?<\/div>/,status===404?'<div id="root"><main class="merk-initial-view"><h1>This listing is no longer available.</h1><p><a href="/browse">Browse available listings</a></p></main></div>':'<div id="root"></div>');
 if(row)html=html.replace(/<div id="root">[^]*?<\/div>/,()=>`<div id="root"><main class="merk-initial-view"><h1>${esc(row.title)}</h1>${visiblePhoto?`<img src="${esc(visiblePhoto)}" alt="${esc(row.title)}" width="320" loading="lazy" decoding="async" style="max-width:100%;height:auto">`: ''}<p style="white-space:pre-line">${esc(details.body)}</p>${Object.keys(details.details).length?`<h2>Item specifications</h2><dl>${Object.entries(details.details).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`:''}<p>${esc(row.city||'')} ${esc(row.region||'')}</p><p>GH₵ ${esc(row.price)}</p><p>${esc((row.condition||'').replaceAll('_',' '))}</p><p>Contact the seller directly to confirm availability, inspect the item and agree on payment. MERK does not process payments.</p><p><a href="/guides/safe-payments.html">Safe buying advice</a></p><a href="/">Browse MERK Marketplace</a> · <a href="/browse">Browse categories and regions</a>${regions.includes(row.region)?` · <a href="${esc(browsePath('region',row.region))}">More listings in ${esc(row.region)}</a>`:''}</main></div>`);
 if(privateRoute||status!==200||social||!row||qualityFlags(row).length){html=html.replace(/<script defer src="\/merk-adsense\.js"><\/script>/gi,'');} if(privateRoute){html=html.replace(/<meta\s+name="google-adsense-account"[^>]*>/gi,'');} if(!indexable)res.setHeader('X-Robots-Tag',privateRoute?'noindex, nofollow':'noindex, follow');res.setHeader('Content-Type','text/html; charset=utf-8');return res.status(status).send(html);
 }catch(e){res.setHeader('Cache-Control','no-store');res.setHeader('Retry-After','60');return res.status(503).send('Marketplace temporarily unavailable. Please retry.');}
}
