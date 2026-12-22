import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,Search,History} from 'lucide-react';
import SearchSuggest from '../SearchSuggest';
import {listingPhotoFallback} from '../lib/supabase';
import './Discovery.css';
export default function MobileSearch({value,onChange,onPick,categories,region,history,listings,onView,onClear,installed}){
 const dialog=useRef(null);const [mobile,setMobile]=useState(()=>matchMedia('(max-width: 760px)').matches);const [draft,setDraft]=useState(value);
 useEffect(()=>{const m=matchMedia('(max-width: 760px)');const f=()=>setMobile(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[]);
 useEffect(()=>{const f=()=>{if(dialog.current?.open)dialog.current.close()};window.addEventListener('popstate',f);return()=>window.removeEventListener('popstate',f)},[]);
 function open(){setDraft(value);dialog.current.showModal();window.history.pushState({...window.history.state,merkDiscovery:true},'',window.location.href)}
 function close(){dialog.current.close();if(window.history.state?.merkDiscovery)window.history.back()}
 function finish(fn){dialog.current.close();if(window.history.state?.merkDiscovery){const run=()=>fn();window.addEventListener('popstate',run,{once:true});window.history.back()}else fn()}
 function pick(q){if(!q.trim())return;finish(()=>{onChange(q);onPick(q)})}
 if(!mobile&&!installed)return <SearchSuggest {...{value,onChange,onPick,categories,region}} placeholder="What are you looking for today?"/>;
 const viewed=history.views.map(id=>listings.find(p=>p.id===id)).filter(Boolean).slice(0,6);
 return <><button type="button" className="merk-discovery-trigger" onClick={open}>{value||'What are you looking for today?'}</button>{createPortal(<dialog ref={dialog} className="merk-discovery" onCancel={e=>{e.preventDefault();close()}}><div className="merk-discovery-head"><button type="button" aria-label="Back" onClick={close}><ArrowLeft/></button><form onSubmit={e=>{e.preventDefault();pick(draft)}}><SearchSuggest value={draft} onChange={setDraft} onPick={pick} categories={categories} region={region} placeholder="Find something on MERK"/><button aria-label="Search"><Search/></button></form></div><div className="merk-discovery-body">{!draft.trim()&&<><div className="merk-discovery-label"><h2>Recent searches</h2>{(history.searches.length>0||viewed.length>0)&&<button onClick={onClear}>Clear activity</button>}</div>{history.searches.length?history.searches.map(q=><button className="merk-recent-query" key={q} onClick={()=>pick(q)}><History size={18}/>{q}<span>↗</span></button>):<p>No saved searches yet.</p>}{viewed.length>0&&<><h2>Recently viewed</h2><div className="merk-recent-products">{viewed.map(p=><button key={p.id} onClick={()=>finish(()=>onView(p))}>{p.image&&<img src={p.image} onError={listingPhotoFallback} loading="lazy" alt=""/>}<span>{p.title}</span><strong>GH₵ {Number(p.price).toLocaleString('en-GH')}</strong></button>)}</div></>}<h2>Explore on MERK</h2><div className="merk-discovery-chips">{['Mobile phones','Apartments','Laptops','Vehicles','Furniture','Fashion','PS5','Solar panels'].map(q=><button key={q} onClick={()=>pick(q)}>{q}</button>)}</div></>}</div></dialog>,document.body)}</>
}
