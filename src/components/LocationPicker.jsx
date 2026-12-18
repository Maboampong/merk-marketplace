import React,{useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {MapPin,ChevronDown,X} from 'lucide-react';
import {publicSupabase} from '../lib/supabase';
import './LocationPicker.css';
const regions=['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];
const fmt=n=>n==null?'—':`${n.toLocaleString('en-GH')} ${n===1?'ad':'ads'}`;
export default function LocationPicker({value,onChange}){
 const dialog=useRef(null),trigger=useRef(null),version=useRef(0);
 const [counts,setCounts]=useState({}),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function refresh(){const run=++version.current;setBusy(true);setError('');setCounts({});try{if(!publicSupabase)throw Error('Database unavailable');const names=['All Ghana',...regions,'Accra','Kumasi','Tema'];const entries=await Promise.all(names.map(async name=>{let req=publicSupabase.from('listings').select('id',{count:'exact',head:true}).eq('status','active');if(regions.includes(name))req=req.eq('region',name);else if(name!=='All Ghana')req=req.ilike('city',name);const {count,error}=await req;if(error)throw error;return [name,count];}));if(run===version.current)setCounts(Object.fromEntries(entries));}catch(e){if(run===version.current)setError('Ad counts are temporarily unavailable.');}finally{if(run===version.current)setBusy(false);}}
 function open(){setQuery('');dialog.current.showModal();refresh();}
 function close(){dialog.current.close();}
 function choose(name){onChange(name);close();}
 const popular=regions.filter(r=>counts[r]>0).sort((a,b)=>counts[b]-counts[a]).slice(0,3);
 const match=r=>r.toLowerCase().includes(query.trim().toLowerCase());
 const row=name=><button type="button" key={name} className="merk-location-row" aria-pressed={value===name} onClick={()=>choose(name)}><span>{name==='All Ghana'?'All parts of Ghana':name}</span><small>{counts[name]>0?fmt(counts[name]):null}</small><span aria-hidden="true">{value===name?'✓':'›'}</span></button>;
 return <><button ref={trigger} type="button" className="merk-location-trigger" onClick={open}><MapPin size={16}/><span>{value==='All Ghana'?'All parts of Ghana':value}</span><ChevronDown size={16}/></button>{createPortal(<dialog ref={dialog} className="merk-location-dialog" aria-labelledby="merk-location-title" onClose={()=>{version.current++;trigger.current?.focus();}} onClick={e=>{if(e.target===dialog.current)close();}}><div className="merk-location-panel"><div className="merk-location-head"><h2 id="merk-location-title">Choose your location:</h2><button type="button" aria-label="Close location selector" onClick={close}><X size={22}/></button></div><input autoFocus aria-label="Find region or city" placeholder="Find region or city..." value={query} onChange={e=>setQuery(e.target.value)}/>{busy&&<small role="status">Updating ad counts…</small>}{error&&<div role="alert">{error} <button type="button" onClick={refresh}>Retry</button></div>}<div className="merk-location-list">{row('All Ghana')}{!query&&popular.length>0&&<><h3>Popular regions:</h3>{popular.map(row)}</>}<h3>All regions:</h3>{regions.filter(match).map(row)}<h3>Major cities:</h3>{['Accra','Kumasi','Tema'].filter(match).map(row)}{query&&!regions.some(match)&&!['Accra','Kumasi','Tema'].some(match)&&<p>No matching location.</p>}</div></div></dialog>,document.body)}</>;
}
