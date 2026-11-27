import React, {useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Search, MapPin, Heart, Menu, X, Plus, ShieldCheck, ChevronDown, SlidersHorizontal, Smartphone, CarFront, House, Laptop, Sofa, Shirt, Sparkles, Wrench, HardHat, Bike, Baby, Sprout, PawPrint, BriefcaseBusiness, FileUser, Factory, Package, ArrowRight, MessageCircle, UserRound, Camera, CheckCircle2} from 'lucide-react';
import './style.css';
import { supabase, backendConfigured } from './lib/supabase';

const categories = [
 ['Vehicles',CarFront],['Property',House],['Phones & Tablets',Smartphone],['Electronics',Laptop],
 ['Home & Furniture',Sofa],['Fashion',Shirt],['Beauty & Personal Care',Sparkles],['Services & Repairs',Wrench],
 ['Construction & Tools',HardHat],['Leisure & Activities',Bike],['Babies & Kids',Baby],['Agriculture & Farming',Sprout],
 ['Animals & Pets',PawPrint],['Jobs',BriefcaseBusiness],['CVs & Employment',FileUser],['Business & Industry',Factory]
];
const sample = [
 {id:1,title:'iPhone 14 Pro • 128GB',price:7800,location:'East Legon, Accra',condition:'Used',category:'Phones & Tablets',emoji:'📱',tag:'Popular'},
 {id:2,title:'Modern 3-bedroom house',price:4500,location:'Spintex, Accra',condition:'For rent',category:'Property',emoji:'🏡',tag:'Verified'},
 {id:3,title:'Toyota Corolla 2016',price:118000,location:'Tema, Greater Accra',condition:'Foreign used',category:'Vehicles',emoji:'🚗',tag:'Featured'},
 {id:4,title:'Samsung 55” Smart TV',price:5200,location:'Kumasi, Ashanti',condition:'Brand new',category:'Electronics',emoji:'📺'},
 {id:5,title:'Luxury living room set',price:9500,location:'Adenta, Accra',condition:'Brand new',category:'Home & Furniture',emoji:'🛋️'},
 {id:6,title:'Men’s casual sneakers',price:450,location:'Madina, Accra',condition:'Brand new',category:'Fashion',emoji:'👟'},
 {id:7,title:'Professional photography',price:800,location:'Osu, Accra',condition:'Service',category:'Services & Repairs',emoji:'📸'},
 {id:8,title:'HP Core i7 laptop',price:6300,location:'Dansoman, Accra',condition:'Used',category:'Electronics',emoji:'💻'}
];
const money = n => 'GH₵ ' + Number(n).toLocaleString('en-GH');

function AuthModal({onClose,onNotice}){
 const [mode,setMode]=useState('register');
 const [method,setMethod]=useState('email');
 const [name,setName]=useState('');
 const [identity,setIdentity]=useState('');
 const [password,setPassword]=useState('');
 const [otp,setOtp]=useState('');
 const [pendingPhone,setPendingPhone]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [info,setInfo]=useState('');
 async function handleSubmit(e){
  e.preventDefault(); setBusy(true); setError(''); setInfo('');
  try{
   if(!supabase) throw new Error('MERK authentication is not configured. Check the Vercel environment variables and redeploy.');
   if(pendingPhone){
    const {error:verifyError}=await supabase.auth.verifyOtp({phone:identity.trim(),token:otp.trim(),type:'sms'});
    if(verifyError) throw verifyError;
    setInfo('Your phone number is verified and your account is ready.');
    setPendingPhone(false);
    return;
   }
   if(mode==='register'){
    if(method==='email'){
     const {data,error:authError}=await supabase.auth.signUp({email:identity.trim(),password,options:{data:{display_name:name.trim()},emailRedirectTo:`${window.location.origin}/` }});
     if(authError) throw authError;
     setInfo(data.session?'Your MERK account has been created.':'Check your email for a verification link to activate your MERK account.');
    }else{
     const {error:authError}=await supabase.auth.signUp({phone:identity.trim(),password,options:{data:{display_name:name.trim()}}});
     if(authError) throw authError;
     setPendingPhone(true);
     setInfo('We sent an SMS verification code. Enter it below to verify your phone number.');
    }
   }else{
    const credentials=method==='email'?{email:identity.trim(),password}:{phone:identity.trim(),password};
    const {error:authError}=await supabase.auth.signInWithPassword(credentials);
    if(authError) throw authError;
    onNotice('You are signed in to MERK.');
    onClose();
   }
  }catch(err){setError(err.message||'Something went wrong. Please try again.');}
  finally{setBusy(false);}
 }
 async function resetPassword(){
  if(method!=='email'){setError('Password recovery by phone is not configured yet.');return;}
  if(!identity.trim()){setError('Enter your email address first.');return;}
  setBusy(true);setError('');
  try{const {error:e}=await supabase.auth.resetPasswordForEmail(identity.trim(),{redirectTo:window.location.origin});if(e)throw e;setInfo('Password reset instructions have been sent to your email.');}
  catch(e){setError(e.message||'Could not send password reset email.');}
  finally{setBusy(false);}
 }
 return <div className="overlay" onClick={onClose}><form className="modal auth-modal" onClick={e=>e.stopPropagation()} onSubmit={handleSubmit}>
  <button type="button" className="close" onClick={onClose}><X/></button>
  <div className="eyebrow dark">YOUR MERK ACCOUNT</div><h2>{pendingPhone?'Verify your phone':mode==='register'?'Join MERK':'Welcome back'}</h2>
  <p className="muted">Create an account or sign in to connect with Ghana’s marketplace.</p>
  {!pendingPhone&&<>
   <div className="auth-tabs"><button type="button" className={mode==='register'?'active':''} onClick={()=>{setMode('register');setError('');setInfo('');}}>Create account</button><button type="button" className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');setInfo('');}}>Sign in</button></div>
   <div className="auth-method"><button type="button" className={method==='email'?'active':''} onClick={()=>{setMethod('email');setIdentity('');setError('');}}>Email</button><button type="button" className={method==='phone'?'active':''} onClick={()=>{setMethod('phone');setIdentity('');setError('');}}>Phone</button></div>
   {mode==='register'&&<label>Your name<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Your full name"/></label>}
   <label>{method==='email'?'Email address':'Phone number' }<input value={identity} onChange={e=>setIdentity(e.target.value)} required type={method==='email'?'email':'tel'} placeholder={method==='email'?'you@example.com':'+233XXXXXXXXX'}/></label>
   <label>Password<input value={password} onChange={e=>setPassword(e.target.value)} required type="password" minLength="8" autoComplete={mode==='register'?'new-password':'current-password'} placeholder="At least 8 characters"/></label>
  </>}
  {pendingPhone&&<label>SMS verification code<input value={otp} onChange={e=>setOtp(e.target.value)} required inputMode="numeric" placeholder="Enter the code sent to your phone"/></label>}
  {error&&<div className="auth-error" role="alert">{error}</div>}
  {info&&<div className="auth-info" role="status">{info}</div>}
  <button className="sell submit" type="submit" disabled={busy}>{busy?'Please wait…':pendingPhone?'Verify phone':mode==='register'?'Create my account':'Sign in'}</button>
  {!pendingPhone&&mode==='login'&&method==='email'&&<button type="button" className="auth-reset" onClick={resetPassword} disabled={busy}>Forgot your password?</button>}
  <small className="auth-note">By continuing, you agree to use MERK responsibly. Keep your password private.</small>
 </form></div>;
}

function App(){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('All categories'),[location,setLocation]=useState('All Ghana'),[modal,setModal]=useState(false),[menu,setMenu]=useState(false),[saved,setSaved]=useState([]),[listings,setListings]=useState(sample),[notice,setNotice]=useState(''),[authOpen,setAuthOpen]=useState(false),[session,setSession]=useState(null);
 React.useEffect(()=>{ if(!supabase) return; supabase.auth.getSession().then(({data})=>setSession(data.session)); const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,nextSession)=>setSession(nextSession)); return ()=>subscription.unsubscribe(); },[]);
 const visible=useMemo(()=>listings.filter(x=>(category==='All categories'||x.category===category)&&(`${x.title} ${x.location} ${x.category}`).toLowerCase().includes(query.toLowerCase())&&(location==='All Ghana'||x.location.toLowerCase().includes(location.toLowerCase()))),[listings,category,query,location]);
 function submit(e){e.preventDefault();const f=new FormData(e.currentTarget);const item={id:Date.now(),title:f.get('title'),price:Number(f.get('price')),location:f.get('location'),condition:f.get('condition'),category:f.get('category'),emoji:'📦',tag:'New'};setListings([item,...listings]);setModal(false);setNotice('Your demo listing has been added. Connect the backend to publish it for everyone.');setCategory('All categories');setQuery('');}
 return <><header><div className="top wrap"><a className="logo" href="#"><span>MERK</span><b>.</b></a><div className="tagline">Ghana’s marketplace</div><nav><a href="#categories">Categories</a><a href="#listings">Explore</a><a href="#how">How it works</a></nav><div className="actions"><button className="plain signin" onClick={()=>session?supabase.auth.signOut():setAuthOpen(true)}>{session?'Sign out':'Sign in'}</button><button className="sell" onClick={()=>setModal(true)}><Plus size={17}/> Sell on MERK</button></div><button className="mobile-menu" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div>{menu&&<div className="mobile-nav"><a href="#categories">Categories</a><a href="#listings">Explore</a><a href="#how">How it works</a><button className="plain" onClick={()=>setAuthOpen(true)}>Sign in / Create account</button></div>}</header>
 <main><section className="hero"><div className="wrap hero-inner"><div className="eyebrow"><span></span> GHANA’S ONLINE MARKETPLACE</div><h1>Find it. Love it.<br/><em>Make it yours.</em></h1><p>Discover great deals from people and businesses across Ghana. Or turn the things you no longer need into cash.</p><form className="searchbox" onSubmit={e=>{e.preventDefault();document.getElementById('listings').scrollIntoView({behavior:'smooth'})}}><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="What are you looking for today?"/><select value={location} onChange={e=>setLocation(e.target.value)}><option>All Ghana</option><option>Accra</option><option>Kumasi</option><option>Tema</option></select><button type="submit">Search</button></form><div className="hero-foot"><span><ShieldCheck size={16}/> Browse with confidence</span><span><MapPin size={16}/> Across all 16 regions</span><span><Heart size={16}/> Deals worth finding</span></div></div><div className="hero-art"><div className="orb orb1"></div><div className="orb orb2"></div><div className="float-card fc1">📱 <span>Phones & tech</span></div><div className="float-card fc2">🚙 <span>Cars & vehicles</span></div><div className="float-card fc3">🏠 <span>Homes & property</span></div><div className="hero-stamp">GOOD<br/>FINDS<br/><b>LIVE HERE.</b></div></div></section>
 <section className="wrap categories" id="categories"><div className="section-head"><div><div className="eyebrow dark">EXPLORE MERK</div><h2>What are you looking for?</h2></div><a href="#listings">Browse all <ArrowRight size={16}/></a></div><div className="cat-grid">{categories.map(([name,Icon])=><button className={'cat '+(category===name?'selected':'')} key={name} onClick={()=>{setCategory(category===name?'All categories':name);document.getElementById('listings').scrollIntoView({behavior:'smooth'})}}><span><Icon size={22}/></span><b>{name}</b><small>Explore listings</small></button>)}</div></section>
 <section className="list-section" id="listings"><div className="wrap"><div className="section-head"><div><div className="eyebrow dark">THE LATEST FINDS</div><h2>{category==='All categories'?'Fresh on MERK':category}</h2><p className="muted">Handpicked opportunities from across Ghana.</p></div><div className="filter"><SlidersHorizontal size={16}/><select value={category} onChange={e=>setCategory(e.target.value)}><option>All categories</option>{categories.map(([n])=><option key={n}>{n}</option>)}</select><ChevronDown size={14}/></div></div>{notice&&<div className="notice" onClick={()=>setNotice('')}>{notice} <X size={15}/></div>}<div className="product-grid">{visible.map(p=><article className="product" key={p.id}><div className="product-photo"><span className="photo-emoji">{p.emoji}</span>{p.tag&&<label>{p.tag}</label>}<button className={'heart '+(saved.includes(p.id)?'active':'')} onClick={()=>setSaved(saved.includes(p.id)?saved.filter(x=>x!==p.id):[...saved,p.id])}><Heart size={18} fill={saved.includes(p.id)?'currentColor':'none'}/></button></div><div className="product-info"><small>{p.category} · {p.condition}</small><h3>{p.title}</h3><strong>{money(p.price)}</strong><div className="product-bottom"><span><MapPin size={13}/>{p.location}</span><button title="Contact seller" onClick={()=>setNotice('Seller messaging will be activated after backend setup.')}><MessageCircle size={17}/></button></div></div></article>)}</div>{visible.length===0&&<div className="empty"><Package size={34}/><h3>No listings found</h3><p>Try another search or category.</p><button className="sell" onClick={()=>{setQuery('');setCategory('All categories');setLocation('All Ghana')}}>Clear filters</button></div>}</div></section>
 <section className="sell-banner"><div className="wrap banner-inner"><div><div className="eyebrow">YOUR NEXT CUSTOMER IS HERE</div><h2>That thing you’re not using?<br/><em>Someone needs it.</em></h2><p>List it on MERK and connect with buyers across Ghana.</p><button className="sell light" onClick={()=>setModal(true)}><Plus size={17}/> Start selling for free</button></div><div className="banner-illustration">📦<span>↗</span></div></div></section>
 <section className="wrap how" id="how"><div className="eyebrow dark">SIMPLE BY DESIGN</div><h2>Good deals. No complicated steps.</h2><div className="steps"><div><span>01</span><h3>Find your thing</h3><p>Search thousands of possibilities by category and location.</p></div><div><span>02</span><h3>Talk to the seller</h3><p>Ask questions, request details and agree on a fair price.</p></div><div><span>03</span><h3>Make it yours</h3><p>Meet safely, inspect your item and complete your deal.</p></div></div></section>
 </main><footer><div className="wrap footer-inner"><div><a className="logo footlogo" href="#">MERK<b>.</b></a><p>Buy better. Sell faster.<br/>Made for Ghana.</p></div><div><b>Marketplace</b><a href="#categories">Browse categories</a><a href="#listings">Latest listings</a><a href="#listings">Featured finds</a></div><div><b>Help & safety</b><a href="#how">How MERK works</a><a href="#how">Safe buying tips</a><a href="mailto:hello@merkshop.com.gh">Contact</a></div><div><b>Coming soon</b><span>Android app</span><span>iPhone app</span><span>Seller dashboard</span></div></div><div className="wrap copyright">© {new Date().getFullYear()} MERK Marketplace. All rights reserved. <span>Built for Ghana 🇬🇭</span></div></footer>
 {authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onNotice={setNotice}/>}
 {modal&&<div className="overlay" onClick={()=>setModal(false)}><form className="modal" onClick={e=>e.stopPropagation()} onSubmit={submit}><button type="button" className="close" onClick={()=>setModal(false)}><X/></button><div className="eyebrow dark">SELL ON MERK</div><h2>Post your first listing</h2><p className="muted">This is a front-end preview. Live publishing requires owner-configured accounts and storage.</p><label>Product or service title<input name="title" required placeholder="e.g. Samsung Galaxy S23"/></label><div className="two"><label>Price (GH₵)<input name="price" type="number" min="1" required placeholder="2500"/></label><label>Condition<select name="condition"><option>Brand new</option><option>Used</option><option>Refurbished</option><option>For rent</option><option>Service</option></select></label></div><label>Category<select name="category">{categories.map(([n])=><option key={n}>{n}</option>)}</select></label><label>Location<input name="location" required placeholder="e.g. Madina, Accra"/></label><button className="sell submit" type="submit"><Plus size={17}/> Add demo listing</button></form></div>}
 <div className="toast" aria-live="polite">{notice&&<span>{notice}</span>}</div></>;
}
createRoot(document.getElementById('root')).render(<App/>);
