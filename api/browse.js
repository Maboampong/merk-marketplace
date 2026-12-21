const base='https://www.merkmarketplace.com';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const regions=['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];
export const browsePath=(kind,value)=>'/browse/'+kind+'/'+encodeURIComponent(value);
export default async function handler(req,res,env=process.env){
 try{
 const kind=req.query.kind||'', value=req.query.value||'';
 if(kind && !['region','category'].includes(kind) || typeof value!=='string' || value.length>150 || (kind==='region'&&!regions.includes(value)))return res.status(404).send('Page not found');
 const key=env.VITE_SUPABASE_ANON_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY;
 if(!key)throw Error('Missing key');
 const q=new URL('/rest/v1/listings',env.VITE_SUPABASE_URL);
 q.searchParams.set('select','id,title,price,city,region,categories!inner(name)');q.searchParams.set('status','eq.active');q.searchParams.set('order','created_at.desc,id.asc');q.searchParams.set('limit','100');
 if(kind==='region')q.searchParams.set('region','eq.'+value);
 if(kind==='category')q.searchParams.set('categories.name','eq.'+value);
 const r=await fetch(q,{headers:{apikey:key},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Database unavailable');const rows=await r.json();
 const path=kind?browsePath(kind,value):'/browse';const title=kind?`${kind==='region'?'Buy and sell in '+value:value+' for sale in Ghana'} | MERK`:'Browse Ghana marketplace listings | MERK';
 const links=kind?'':`<h2>Regions</h2><nav>${regions.map(v=>`<a href="${esc(browsePath('region',v))}">${esc(v)}</a>`).join(' ')}</nav><h2>Categories with listings</h2><nav>${[...new Set(rows.map(x=>x.categories?.name).filter(Boolean))].map(v=>`<a href="${esc(browsePath('category',v))}">${esc(v)}</a>`).join(' ')}</nav>`;
 const items=rows.map(x=>`<li><a href="/?listing=${encodeURIComponent(x.id)}">${esc(x.title)}</a><p>GH₵ ${esc(x.price)} · ${esc(x.city||x.region)}</p></li>`).join('');
 res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','public, s-maxage=300');if(!rows.length)res.setHeader('X-Robots-Tag','noindex, follow');
 return res.status(200).send(`<!doctype html><html lang="en-GH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc('Browse approved MERK advertisements '+(value?'for '+value:'across Ghana')+'. Contact sellers directly.')}"/><meta name="robots" content="${rows.length?'index, follow':'noindex, follow'}"><link rel="canonical" href="${esc(base+path)}"><link rel="icon" href="/merk.svg"><style>body{margin:0;font:16px system-ui;color:#101820;background:#fafafa}header{background:#101820;padding:22px;color:white}header a{color:white;font-weight:bold;text-decoration:none}main{max-width:1000px;margin:auto;padding:24px}a{color:#795000}nav{display:flex;flex-wrap:wrap;gap:12px}nav a,li{background:white;border:1px solid #ddd;border-radius:10px;padding:14px}ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}li p{margin-bottom:0}</style></head><body><header><a href="/">MERK<span style="color:#f5ad36">.</span></a></header><main><a href="/browse">Browse Ghana</a> · <a href="/">Back to Home</a><h1>${esc(title.split(' | ')[0])}</h1>${links}<p>${esc(kind==='region'?`Explore current advertisements from sellers in ${value}, Ghana. Compare asking prices and locations, then open a listing to contact the seller directly.`:kind==='category'?`Explore ${value} advertisements from independent sellers across Ghana. Compare prices and contact sellers directly.`:'Browse current advertisements across Ghana by region or category.')}</p><h2>Available advertisements (${rows.length}${rows.length===100?'+':''})</h2>${items?`<ul>${items}</ul>`:'<p>No available listings yet.</p>'}<p><a href="/?page=search${kind==='region'?'&amp;region='+encodeURIComponent(value):kind==='category'?'&amp;category='+encodeURIComponent(value):''}">View marketplace search</a></p></main></body></html>`);
 }catch(e){res.setHeader('Cache-Control','no-store');return res.status(503).send('Marketplace temporarily unavailable');}
}
