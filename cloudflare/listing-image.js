// Cache only photographs attached to active public listings. No credentials from visitors.
const uuid='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const pattern=new RegExp(`^/merk-images/(${uuid})/(${uuid})/(${uuid}\\.(?:jpg|jpeg|png|webp))$`,'i');
const fail=(status)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
export async function listingImage(request,env,ctx,cache=globalThis.caches?.default,fetcher=fetch){
 const u=new URL(request.url), match=pattern.exec(u.pathname);
 if(!match||u.search||!['GET','HEAD'].includes(request.method))return fail(404);
 const path=match.slice(1).join('/');
 const key=new Request(u.origin+u.pathname);
 const respond=(r,state)=>{const h=new Headers(r.headers);h.set('X-MERK-Image-Cache',state);return new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers:h});};
 try{
  const hit=await cache?.match(key);if(hit)return respond(hit,'HIT');
  const base=new URL(env.VITE_SUPABASE_URL);const apiKey=env.VITE_SUPABASE_ANON_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if(base.protocol!=='https:'||!apiKey)return fail(503);
  const check=new URL('/rest/v1/listings',base);check.searchParams.set('select','id,listing_images(storage_path)');check.searchParams.set('id','eq.'+match[2]);check.searchParams.set('status','eq.active');
  const verified=await fetcher(check,{headers:{apikey:apiKey},redirect:'error'});if(!verified.ok)return fail(503);
  const rows=await verified.json();if(!rows.some(row=>row.listing_images?.some(i=>i.storage_path===path)))return fail(404);
  const upstream=await fetcher(new URL('/storage/v1/object/public/listing-images/'+path,base),{redirect:'error'});
  if(!upstream.ok)return fail(upstream.status===404?404:502);
  const type=upstream.headers.get('Content-Type')?.split(';')[0];if(!['image/jpeg','image/png','image/webp'].includes(type))return fail(415);
  const response=new Response(upstream.body,{headers:{'Content-Type':type,'Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'cross-origin'}});
  if(cache&&ctx?.waitUntil)ctx.waitUntil(cache.put(key,response.clone()).catch(()=>{}));
  return respond(response,'MISS');
 }catch{return fail(502);}
}
