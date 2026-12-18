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
 async function load(){const r=await publicSupabase.rpc('merk_live_deals');if(r.error){setError(r.error.message);return;}setOffers(r.data||[]);}
 useEffect(()=>{load();const t=setInterval(()=>{setNow(new Date());load();},60000);return()=>clearInterval(t);},[]);
 useEffect(()=>{let live=true;setMine([]);setMatches([]);if(!user)return;async function refresh(){const [a,b]=await Promise.all([supabase.from('listings').select('id,title,price').eq('seller_id',user.id).eq('status','active'),supabase.rpc('merk_my_deal_matches')]);if(live){if(!a.error)setMine(a.data||[]);if(!b.error)setMatches(b.data||[]);}}refresh();const t=setInterval(refresh,60000);return()=>{live=false;clearInterval(t);};},[user?.id]);
 async function submit(e){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);setError('');try{const r=await supabase.rpc('merk_set_deal',{p_listing:f.get('listing'),p_price:Number(f.get('price'))});if(r.error)throw r.error;await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
 if(!name)return null;
 return <section className="wrap merk-seasonal"><h2>{name}</h2><p>Limited-time seller-approved offers. Compare prices and contact sellers directly. The original listing may still show its normal price; confirm the offer with the seller. Offers expire at midnight Ghana time.</p>{error&&<p role="alert">{error}</p>}{matches.length>0&&<p role="status">{matches.length} current offers match your saved buyer requests. See matching offers below.</p>}{mine.length>0&&<form onSubmit={submit}><h3>Offer a better deal today</h3><p>Compare similar items in your region before choosing a discount. Your normal listing price stays unchanged. {now.getUTCHours()>=17?'Final hours: review your offer before midnight.':'Choose a price that works for you and your buyers.'}</p><label>Listing<select name="listing" required>{mine.map(p=><option key={p.id} value={p.id}>{p.title} — GH₵ {p.price}</option>)}</select></label><label>Offer price (GH₵)<input name="price" type="number" min="0.01" step="0.01" required/></label><button className="sell" disabled={busy}>Publish my offer</button></form>}{offers.length? <div className="merk-deal-grid">{offers.map(p=><article key={p.id}><h3>{p.title}</h3><p><del>GH₵ {p.original_price}</del> <strong>GH₵ {p.offer_price}</strong></p><small>{p.region}{matches.some(x=>x.id===p.id)?' · Matches your request':''}</small><p><a href={`/?listing=${p.id}`} onClick={e=>{e.preventDefault();onOpen(p);}}>View listing and contact seller</a></p></article>)}</div>:<p>No offers yet. Check again later.</p>}</section>;
}
