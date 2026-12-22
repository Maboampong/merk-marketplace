/* Load the official Auto ads library once on eligible public web routes. */
(()=>{
 const u=new URL(location.href),p=u.searchParams;
 if(u.pathname!=='/'&&u.pathname!=='/index.html')return;
 if(p.has('panel')||p.has('tab')||p.has('conversation')||/access_token|refresh_token|type=recovery/i.test(u.hash))return;
 if(p.has('page')&&!['search','listing'].includes(p.get('page')))return;
 if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||document.referrer.startsWith('android-app://'))return;
 if(document.querySelector('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'))return;
 const s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5125385981259389';document.head.appendChild(s);
})();
