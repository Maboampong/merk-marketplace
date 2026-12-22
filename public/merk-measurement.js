/* Public-page measurement; no advertising requests before approval. */
(()=>{
 const id='G-2N8Q7GC30J', key='merk_measurement_consent_v2';
 if(window.merkMeasurement)return;
 let last='', initialized=false, timer;
 const choice=()=>{try{return localStorage.getItem(key)}catch{return null}};
 function route(){const u=new URL(location.href),p=u.searchParams;
 if(/^(\/reset-password|\/auth\/callback)/.test(u.pathname)||p.has('panel')||['account','messages'].includes(p.get('page'))||u.hash.includes('access_token'))return null;
 if(u.pathname==='/'){if(p.has('listing'))return '/?page=listing';if(p.get('page')==='search')return '/?page=search';return '/';}
 if(/^\/(guides|browse|help)(\/|$)/.test(u.pathname))return u.pathname.startsWith('/browse/')?'/browse':u.pathname;
 return null;}
 function track(){const path=route();if(choice()!=='accepted'||!path){last='';return;}
 window['ga-disable-'+id]=false;
 if(!initialized){initialized=true;window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
 window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 window.gtag('js',new Date());window.gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+path,page_referrer:''});
 const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.appendChild(s);}
 const u=new URL(location.href);const signature=path+'|'+(u.searchParams.get('listing')||'')+'|'+(u.searchParams.get('page')==='search'?JSON.stringify(['q','category','region'].map(k=>u.searchParams.get(k)||'')):'');if(signature===last)return;last=signature;
 const title=path==='/'?'MERK Marketplace Ghana':path==='/?page=listing'?'Listing | MERK':path==='/?page=search'?'Search listings | MERK':document.title;
 window.gtag('event','page_view',{page_location:location.origin+path,page_title:title,page_referrer:''});}
 function refresh(){clearTimeout(timer);if(choice()!=='accepted'){window['ga-disable-'+id]=true;last='';return;}timer=setTimeout(track,150);}
 window.merkMeasurement={refresh};window['ga-disable-'+id]=true;
 for(const method of ['pushState','replaceState']){const original=history[method];history[method]=function(...args){const result=original.apply(this,args);refresh();return result;};}
 addEventListener('popstate',refresh);addEventListener('storage',refresh);refresh();
})();
