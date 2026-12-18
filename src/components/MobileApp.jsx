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
 const [prompt,setPrompt]=useState(null),[help,setHelp]=useState(false),[done,setDone]=useState(false);
 useEffect(()=>{const capture=e=>{e.preventDefault();setPrompt(e);};const installed=()=>{setDone(true);setPrompt(null);};window.addEventListener('beforeinstallprompt',capture);window.addEventListener('appinstalled',installed);return()=>{window.removeEventListener('beforeinstallprompt',capture);window.removeEventListener('appinstalled',installed);};},[]);
 if(done||!visible)return null;
 return <div className="merk-install wrap"><button type="button" onClick={async()=>{if(!prompt){setHelp(!help);return;}try{await prompt.prompt();const result=await prompt.userChoice;if(result.outcome==='accepted')setDone(true);}catch{setHelp(true);}finally{setPrompt(null);}}}><Download size={18}/> Install MERK app</button>{help&&<p>Android: open Chrome or Samsung Internet, open the browser menu and choose Install app or Add to Home screen. iPhone: open Safari, tap Share, then Add to Home Screen.</p>}</div>;
}
export function AppNavigation({active,onHome,onSaved,onSell,onMessages,onProfile}){
 const tabs=[['home','Home',House,onHome],['saved','Saved',Heart,onSaved],['sell','Sell',Plus,onSell],['messages','Chats',MessageCircle,onMessages],['profile','My MERK',UserRound,onProfile]];
 return <nav className="merk-app-nav" aria-label="App navigation">{tabs.map(([id,label,Icon,action])=><button key={id} type="button" aria-current={active===id?'page':undefined} className={id==='sell'?'merk-app-sell':''} onClick={action}><span><Icon size={23}/></span><small>{label}</small></button>)}</nav>;
}
