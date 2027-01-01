import React,{useEffect,useState} from 'react';
import {House,Heart,Plus,MessageCircle,UserRound,Download} from 'lucide-react';
import './MobileApp.css';
export function useInstalledApp(){
 const check=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
 const [installed,setInstalled]=useState(check);
 useEffect(()=>{const m=window.matchMedia('(display-mode: standalone)');const update=()=>setInstalled(check());m.addEventListener?.('change',update);window.addEventListener('appinstalled',update);return()=>{m.removeEventListener?.('change',update);window.removeEventListener('appinstalled',update);};},[]);
 useEffect(()=>{document.documentElement.classList.toggle('merk-installed',installed);return()=>document.documentElement.classList.remove('merk-installed');},[installed]);return installed;
}
export function InstallApp({visible=true}){
 if(!visible)return null;
 return <div className="merk-install-band"><div className="merk-install wrap"><a className="merk-download-link" href="/download"><Download size={18}/> Download MERK app</a></div></div>;
}
export function AppNavigation({hidden=false,active,onHome,onSaved,onSell,onMessages,onProfile}){
 const tabs=[['home','Home',House,onHome],['saved','Saved',Heart,onSaved],['sell','Sell',Plus,onSell],['messages','Chats',MessageCircle,onMessages],['profile','My MERK',UserRound,onProfile]];
 return <nav className={"merk-app-nav"+(hidden?" merk-app-nav-hidden":"")} aria-hidden={hidden||undefined} aria-label="App navigation">{tabs.map(([id,label,Icon,action])=><button key={id} tabIndex={hidden?-1:0} type="button" aria-current={active===id?'page':undefined} className={id==='sell'?'merk-app-sell':''} onClick={action}><span><Icon size={23}/></span><small>{label}</small></button>)}</nav>;
}
