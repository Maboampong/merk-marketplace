import React,{useEffect,useState} from 'react';
import {supabase,publicSupabase} from '../lib/supabase';
export function campaign(d=new Date()){
 const m=d.getUTCMonth()+1,n=d.getUTCDate(),w=d.getUTCDay();
 if(m===11&&w===5&&n>=22&&n<=28)return 'Black Friday';
 if(w===5)return 'MERK Friday Deals';
 if(m===12&&n<=26)return 'Christmas Deals';
 if((m===12&&n>=28)||(m===1&&n<=7))return 'New Year Deals';
 return '';
}
export default function SeasonalDeals({user,onOpen}){
 const [now,setNow]=useState(new Date()),[offers,setOffers]=useState([]),[mine,setMine]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[matches,setMatches]=useState([]);
 const name=campaign(now);
 const [expanded,setExpanded]=useState(false);
 async function load(){const r=await publicSupabase.rpc('merk_live_deals');if(r.error){setError(r.error.message);return;}setOffers(r.data||[]);}
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(t);},[]);
 useEffect(()=>{setExpanded(false);setOffers([]);setError('');if(!name)return;load();const tick=()=>{if(document.visibilityState==="visible")load();};const t=setInterval(tick,300000);document.addEventListener("visibilitychange",tick);return()=>{clearInterval(t);document.removeEventListener("visibilitychange",tick);};},[name]);
 useEffect(()=>{let live=true;setMine([]);setMatches([]);if(!user||!name)return;let denied=false,running=false;async function refresh(){if(running||document.visibilityState!=="visible")return;running=true;try{const {data:{session}}=await supabase.auth.getSession();if(!live||session?.user?.id!==user.id)return;const [a,b]=await Promise.all([supabase.from('listings').select('id,title,price').eq('seller_id',user.id).eq('status','active'),denied?Promise.resolve({data:[],error:null}):supabase.rpc('merk_my_deal_matches')]);if(b.error?.code==="42501"||b.status===401||b.status===403)denied=true;if(live){if(!a.error)setMine(a.data||[]);if(!b.error)setMatches(b.data||[]);}}finally{running=false;}}refresh();const t=setInterval(refresh,300000);document.addEventListener("visibilitychange",refresh);return()=>{live=false;clearInterval(t);document.removeEventListener("visibilitychange",refresh);};},[user?.id,name]);
 async function submit(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');try{const r=await supabase.rpc('merk_set_deal',{p_listing:f.get('listing'),p_price:Number(f.get('price'))});if(r.error)throw r.error;await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 if(!name||(!offers.length&&!mine.length))return null;
 return <section className="wrap merk-seasonal"><button type="button" className="merk-deals-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}><span><strong>{name}</strong>{offers.length>0&&<small>{offers.length} {offers.length===1?"offer":"offers"}{matches.length?` · ${matches.length} matching your requests`:""}</small>}</span><span>{expanded?"Close":offers.length?"View deals":"Create an offer"} {expanded?"−":"+"}</span></button>{expanded&&<div className="merk-deals-content"><p>Seller-approved offers end at midnight. Confirm prices with sellers.</p>{error&&<p role="alert">{error}</p>}{matches.length>0&&<p role="status">{matches.length} current offers match your saved buyer requests. See matching offers below.</p>}{mine.length>0&&<form onSubmit={submit}><h3>Offer a better deal today</h3><p>Your normal price stays unchanged. {now.getUTCHours()>=17?'Final hours: review your offer before midnight.':'Choose a competitive offer.'}</p><label>Listing<select name="listing" required>{mine.map(p=><option key={p.id} value={p.id}>{p.title} — GH₵ {p.price}</option>)}</select></label><label>Offer price (GH₵)<input name="price" type="number" min="0.01" step="0.01" required/></label><button className="sell" disabled={busy}>Publish my offer</button></form>}{offers.length? <div className="merk-deal-grid">{offers.map(p=><article key={p.id}><h3>{p.title}</h3><p><del>GH₵ {p.original_price}</del> <strong>GH₵ {p.offer_price}</strong></p><small>{p.region}{matches.some(x=>x.id===p.id)?' · Matches your request':''}</small><p><a href={`/?listing=${p.id}`} onClick={e=>{e.preventDefault();onOpen(p);}}>View listing and contact seller</a></p></article>)}</div>:null}</div>}</section>;
}
