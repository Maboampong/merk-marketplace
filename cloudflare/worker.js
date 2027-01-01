import {listingImage} from './listing-image.js';
import browse from '../api/browse.js';
import listing from '../api/listing-page.js';
import sitemap from '../api/sitemap.js';
import legacy from '../api/legacy-explore.js';
async function invoke(handler,query,request,env){
 const headers=new Headers(); let status=200,body=null;
 const res={setHeader(k,v){headers.set(k,v)},status(n){status=n;return this},send(v){body=v;return this},end(){return this}};
 await handler({query,headers:{host:new URL(request.url).host},getTemplate:()=>env.ASSETS.fetch(new Request(new URL('/index.html',request.url)))},res,env);
 if(!headers.has('Cache-Control'))headers.set('Cache-Control','no-store');
 return new Response(request.method==='HEAD'?null:body,{status,headers});
}
export default {async fetch(request,env,ctx){
 const u=new URL(request.url), p=u.pathname, q=Object.fromEntries(u.searchParams);
 if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
 if(p.startsWith('/merk-images/'))return listingImage(request,env,ctx);
 let r;
 if(p==='/download.html')r=new Response(null,{status:308,headers:{Location:'/download'}});
 else if(p==='/sitemap.xml')r=await invoke(sitemap,q,request,env);
 else if(p==='/browse')r=await invoke(browse,{},request,env);
 else if(/^\/browse\/[^/]+\/[^/]+$/.test(p)){try{const [, ,kind,value]=p.split('/');r=await invoke(browse,{kind:decodeURIComponent(kind),value:decodeURIComponent(value)},request,env)}catch{r=new Response('Not found',{status:404})}}
 else if(/^\/share\/[^/]+$/.test(p))r=await invoke(listing,{listing:p.split('/')[2],social:'1'},request,env);
 else if(p==='/'&&!u.searchParams.has('listing')&&q.page==='explore')r=await invoke(legacy,q,request,env);
 else if(p==='/'&&['listing','page','panel'].some(k=>u.searchParams.has(k)))r=await invoke(listing,q,request,env);
 else if(['/','/download','/reset-password','/auth/callback'].includes(p)){
  const target=p==='/download'?'/download.html':'/index.html';
  r=await env.ASSETS.fetch(new Request(new URL(target,u),request));
  // Assets may canonicalize HTML paths; follow internal redirect once.
  if(r.status>=300&&r.status<400&&r.headers.has('Location'))r=await env.ASSETS.fetch(new Request(new URL(r.headers.get('Location'),u),request));
 }else r=await env.ASSETS.fetch(request);
 const h=new Headers(r.headers);
 if(p==='/ads.txt'&&r.status===200){h.set('Content-Type','text/plain; charset=utf-8');h.set('Cache-Control','public, max-age=300, must-revalidate');}
 if(p==='/reset-password'||p==='/auth/callback')h.set('X-Robots-Tag','noindex, nofollow');
 if(p==='/downloads/merk-marketplace-ghana.apk'){h.set('Content-Type','application/vnd.android.package-archive');h.set('Content-Disposition','attachment; filename="MERK-Marketplace-Ghana.apk"');h.set('X-Content-Type-Options','nosniff');h.set('Cache-Control','public, max-age=0, must-revalidate');h.set('X-Robots-Tag','noindex');}
 if(u.hostname.endsWith('.workers.dev'))h.set('X-Robots-Tag','noindex, nofollow');
 return new Response(request.method==='HEAD'?null:r.body,{status:r.status,headers:h});
}};
