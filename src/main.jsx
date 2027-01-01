import AuthCaptcha,{captchaSiteKey} from './components/AuthCaptcha.jsx';
import {useAppScroll,AppRefreshIndicator} from './components/AppScroll.jsx';
import {canonicalCategory,uniqueCategories} from './lib/categoryAliases.js';
import ListingQuality from './components/ListingQuality.jsx';
import {pack} from './lib/listingQuality.js';
import {useAccountSafety,SafetyNotice} from './components/AccountSafety.jsx';
import {ListingPhoto, ListingCard, ListingGrid} from './components/ListingPhoto.jsx';
import {listingPhotoUrl} from './lib/supabase.js';
import {optimizeListingImage} from './lib/imageOptimize.js';
import SeasonalDeals from './components/SeasonalDeals.jsx';
import BuyerRequests from './components/BuyerRequests.jsx';
import {useInstalledApp,InstallApp,AppNavigation} from './components/MobileApp.jsx';
import LocationPicker from './components/LocationPicker.jsx';
import {categoryArt} from './lib/categoryArt.js';
import InviteFriends from './components/InviteFriends.jsx';
import {HeaderAvatar} from './pages/Avatar.jsx';
import Footer from './pages/Footer.jsx';
import MobileSearch from './components/MobileSearch.jsx';


import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Search, MapPin, Heart, Menu, X, Plus, ShieldCheck, ChevronDown, SlidersHorizontal, Smartphone, CarFront, House, Laptop, Sofa, Shirt, Sparkles, Wrench, HardHat, Bike, Baby, Sprout, PawPrint, BriefcaseBusiness, FileUser, Factory, Package, ArrowRight, MessageCircle, Camera } from 'lucide-react';
import './style.css';
import './InterfaceConsistency.css';
import './ClientMessaging.css';
import Clients from './pages/Clients.jsx';
import AmountInput from './components/AmountInput.jsx';
import {parseAmount} from './lib/amount.js';
import './HomepageProtection.css';
import './SeasonalInterface.css';
import './DesktopHero.css';
import './MobileCompact.css';
import './ListingCards.css';
import {checked} from './lib/checked.js';
const Account = React.lazy(() => import('./pages/Account.jsx'));

import ResetPassword from './pages/ResetPassword.jsx';
import { supabase, publicSupabase, logPublicError, backendConfigured, recoveryRoute } from './lib/supabase';

const Inbox = React.lazy(() => import('./pages/Inbox.jsx'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail.jsx'));
const SearchResults = React.lazy(() => import('./pages/SearchResults.jsx'));
const categoryIcons = {
  'Vehicles': CarFront, 'Property': House, 'Phones & Tablets': Smartphone,
  'Electronics': Laptop, 'Home & Furniture': Sofa, 'Fashion': Shirt,
  'Beauty & Personal Care': Sparkles, 'Services & Repairs': Wrench,
  'Construction & Tools': HardHat, 'Leisure & Activities': Bike,
  'Babies & Kids': Baby, 'Agriculture & Farming': Sprout,
  'Animals & Pets': PawPrint, 'Jobs': BriefcaseBusiness,
  'CVs & Employment': FileUser, 'Business & Industry': Factory
};
const regions=['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];
const money = n => 'GH₵ ' + Number(n || 0).toLocaleString('en-GH');
const conditionLabels = {
  brand_new: 'Brand new', like_new: 'Like new', used: 'Used',
  refurbished: 'Refurbished', for_rent: 'For rent', service: 'Service'
};

function normalizeGhanaPhone(value) {
  const phone=String(value??'').trim().replace(/[\s()-]/g,'');
  if (/^0[2-5]\d{8}$/.test(phone)) return '+233'+phone.slice(1);
  if (/^(?:\+233|233)[2-5]\d{8}$/.test(phone)) return '+'+phone.replace(/^\+/, '');
  throw new Error('Enter a valid Ghanaian phone number, for example 024 123 4567.');
}

function AuthModal({ onClose, onNotice }) {
  const [mode,setMode]=useState('login');
  const [name,setName]=useState(''), [identity,setIdentity]=useState('');
  const formRef=React.useRef(null);
  const [showPassword,setShowPassword]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(''), [info,setInfo]=useState('');
  const [emailRequest,setEmailRequest]=useState('');
  const [captchaToken,setCaptchaToken]=useState(''),[captchaAttempt,setCaptchaAttempt]=useState(0);
  async function handleSubmit(e) {
    e.preventDefault(); if(busy)return; if(captchaSiteKey&&!captchaToken){setError('Complete the security verification first.');return;} const fields=new FormData(e.currentTarget); const identity=String(fields.get('username')??''); const password=String(fields.get('password')??''); setBusy(true); setError(''); setInfo(''); setEmailRequest('');
    try {
      if (!supabase) throw new Error('MERK is not connected to Supabase. Please check the website configuration.');
      if(mode==='register') {
        if(fields.get('adult_confirmation')!=='on') throw new Error('You must be 18 or older to register on MERK.');
        const phone=normalizeGhanaPhone(fields.get('contact_phone'));
        if(!name.trim()) throw new Error('Enter your full name.');
        const {data,error:e2}=await supabase.auth.signUp({email:identity.trim().toLowerCase(),password,options:{captchaToken:captchaToken||undefined,data:{display_name:name.trim(),adult_self_declared:true,contact_phone:phone},emailRedirectTo:window.location.origin}});
        if(e2) throw e2;
        if(data.session){onNotice('Your account is ready.');onClose();return;}
        setEmailRequest('verification'); setInfo('Check your email for the verification link to activate your MERK account.');
      } else {
        const credentials={email:identity.trim().toLowerCase(),password,options:{captchaToken:captchaToken||undefined}};
        const {error:e2}=await supabase.auth.signInWithPassword(credentials);
        if(e2) throw e2;
        onNotice('You are signed in to MERK.');
        if(window.PasswordCredential && navigator.credentials?.store){try{const credential=new window.PasswordCredential({id:identity.trim(),password}); await navigator.credentials.store(credential);}catch{ /* Browser may not support credential saving. */ }}
        onClose();
      }
    } catch(err) { setError(err.code==='invalid_credentials'?'Email and password do not match. Check the account details or reset your password.':err.status===429?'Email or request limit reached. Wait before retrying. The administrator may need to configure SMTP.':err.message||'Something went wrong. Please try again.'); }
    finally { setBusy(false);setCaptchaToken('');setCaptchaAttempt(n=>n+1); }
  }
  async function resetPassword() {
    const identity=String(new FormData(formRef.current).get('username')||'');
    if(!identity.trim()) {setError('Enter your email address first.');return;}
    if(busy)return;
    if(captchaSiteKey&&!captchaToken){setError('Complete the security verification first.');return;}
    if(!formRef.current?.elements.username?.checkValidity()){setError('Enter a valid email address.');return;}
    setBusy(true);setError('');setInfo('');setEmailRequest('');
    try {const {error:e}=await supabase.auth.resetPasswordForEmail(identity.trim().toLowerCase(),{captchaToken:captchaToken||undefined,redirectTo:`${window.location.origin}/reset-password`});if(e)throw e;setEmailRequest('reset');setInfo('If an account exists, password reset instructions will be sent to your email.');}
    catch(e){setError(e.status===429?'Too many requests. Please wait before requesting another email.':'Could not request a reset email. Please try again later.');}
    finally{setBusy(false);setCaptchaToken('');setCaptchaAttempt(n=>n+1);}
  }
  return <div className="overlay" onClick={onClose}><form className="modal auth-modal" id="merk-auth-form" ref={formRef} autoComplete="on" method="post" onClick={e=>e.stopPropagation()} onSubmit={handleSubmit}>
    <button type="button" className="close" disabled={busy} onClick={onClose}><X/></button>
    <div className="eyebrow dark">YOUR MERK ACCOUNT</div><h2>{mode==='register'?'Join MERK':'Welcome back'}</h2>
    <p className="muted">Create an account or sign in to Ghana’s marketplace. Account verification is by email, not SMS.</p>
    <>
      <div className="auth-tabs"><button disabled={busy} type="button" className={mode==='register'?'active':''} onClick={()=>{setMode('register');setError('');setInfo('');setEmailRequest('');}}>Create account</button><button disabled={busy} type="button" className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');setInfo('');setEmailRequest('');}}>Sign in</button></div>

      {mode==='register'&&<label>Your name:<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Your full name"/></label>}
      {mode==='register'&&<label>Phone number:<input name="contact_phone" type="tel" autoComplete="tel" required placeholder="024 123 4567"/><small>Used as contact information, not SMS verification.</small></label>}
      <label>Email address:<input id="merk-username" name="username" defaultValue={identity} onChange={e=>setIdentity(e.target.value)} required autoComplete="username" type="email" placeholder="you@example.com"/></label>
      <label>Password:<input id="merk-password" name="password" key={mode} required type={showPassword?"text":"password"} minLength={mode==='register'?8:undefined} autoComplete={mode==='register'?'new-password':'current-password'} placeholder={mode==='register'?"At least 8 characters":"Enter your password"}/><button type="button" className="auth-reset" onClick={()=>setShowPassword(v=>!v)}>{showPassword?"Hide password":"Show password"}</button></label>
    </>
    {mode==='register'&&<label><input type="checkbox" name="adult_confirmation" required/> I am at least 18 years old and accept the <a href="/legal/terms.html" target="_blank" rel="noopener noreferrer">Terms of Use</a>.</label>}

    <AuthCaptcha onToken={setCaptchaToken} attempt={captchaAttempt}/>
    {error&&<div className="auth-error" role="alert">{error}</div>}{info&&<div className="auth-info" role="status">{info}{emailRequest&&<div className="auth-mail-help"><strong>Can't find the email?</strong><p>Wait a few minutes, then check Spam or Junk and other inbox tabs. In Gmail, select Not spam if you recognise the email you requested. Check that the sender and link are legitimate before opening. Never share your verification or reset link.</p><a href="https://mail.google.com/" target="_blank" rel="noopener noreferrer">Open Gmail</a></div>}</div>}
    <button className="sell submit" type="submit" disabled={busy}>{busy?'Please wait…':mode==='register'?'Create my account':'Sign in'}</button>
    {mode==='login'&&<button type="button" className="auth-reset" onClick={resetPassword} disabled={busy}>Forgot your password?</button>}
    {!emailRequest&&<p className="auth-mail-hint">Verification and password reset emails may arrive in Spam or Junk. Please check there if you cannot find them in your inbox.</p>}
    <small className="auth-note">Your browser may offer to save your sign-in details. MERK never stores your password in cookies.</small>
  </form></div>;
}

function PhotoPreview({file,onRemove,busy}){const [url,setUrl]=useState('');useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u);},[file]);return <div><img src={url} alt={file.name}/><button type="button" disabled={busy} onClick={onRemove}>Remove</button></div>;}
function ListingModal({onClose,onCreated,onNotice,categories,categoryError,reloadCategories,installedApp=false}) {
 const [qualityCategory,setQualityCategory]=useState(''),[qualityDetails,setQualityDetails]=useState({}),[qualityBody,setQualityBody]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [photos,setPhotos]=useState([]);
  const [progress,setProgress]=useState('');
  function choosePhotos(e){
    const incoming=Array.from(e.currentTarget.files||[]);
    e.currentTarget.value='';
    const next=[...photos], warnings=[];
    for(const file of incoming){
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760||!file.size){warnings.push(`${file.name}: choose a nonempty JPG, PNG or WEBP up to 10 MB.`);continue;}
      if(next.some(x=>x.name===file.name&&x.size===file.size&&x.lastModified===file.lastModified))continue;
      if(next.length>=10){warnings.push('Maximum 10 photos. Extra files were not added.');break;}
      next.push(file);
    }
    setPhotos(next);setError(warnings.join(' '));
  }
  async function submit(e) {
    e.preventDefault(); if(busy)return; const f=new FormData(e.currentTarget); setBusy(true);setError('');setProgress('Creating your listing…'); let created=null; const paths=[];
    try {
      if(!supabase) throw new Error('MERK is not connected to its database.');
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(authError) throw authError;
      if(!user) throw new Error('Please sign in before posting an item.');

      if(f.get('policy_confirmation')!=='on') throw new Error('Confirm the listing rules before submitting.');
      const categoryId=f.get('category_id');
      const title=String(f.get('title')||'').trim();
      const description=pack(qualityBody,qualityDetails,categories.find(c=>c.id===categoryId)?.name||'',photos.length);
      if(title.length<5||title.length>120) throw new Error('Enter a title of 5–120 characters.');
      if(!f.get('region')||!String(f.get('city')||'').trim()) throw new Error('Choose a region and enter your city.');
      if(f.get('price')===''||!Number.isFinite(parseAmount(f.get('price')))||parseAmount(f.get('price'))<0) throw new Error('Enter a valid nonnegative price.');
      if(!categories.some(c=>c.id===categoryId)) throw new Error('Please choose a category. If none appear, retry loading categories.');
      if(photos.length>10) throw new Error('You can upload up to 10 photographs.');
      for(const file of photos) {
        if(!['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Use JPG, PNG or WEBP photographs only.');
        if(file.size>10*1024*1024) throw new Error('Each photograph must be 10 MB or smaller.');
      }
      const {data:listing,error:insertError}=await supabase.from('listings').insert({
        seller_id:user.id,category_id:categoryId,title,description,
        price:parseAmount(f.get('price')),currency:'GHS',
        condition:f.get('condition'),region:String(f.get('region')).trim(),
        city:String(f.get('city')).trim(),area:String(f.get('area')||'').trim()||null,
        status:'draft'
      }).select('id').single();
      if(insertError) throw insertError; created=listing.id;
      const uploaded=[];
      for(let i=0;i<photos.length;i++) {
        setProgress(`Uploading photo ${i+1} of ${photos.length}…`);
        const file=await optimizeListingImage(photos[i]);
        const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
        const path=`${user.id}/${listing.id}/${crypto.randomUUID()}.${ext}`;
        const {error:uploadError}=await supabase.storage.from('listing-images').upload(path,file,{contentType:file.type,cacheControl:"2592000",upsert:false});
        if(uploadError) throw uploadError; paths.push(path);
        uploaded.push({listing_id:listing.id,storage_path:path,alt_text:title,sort_order:i});
      }
      setProgress('Saving product photographs…');
      if(uploaded.length) {
        const {error:imageError}=await supabase.from('listing_images').insert(uploaded);
        if(imageError) throw imageError;
      }
      await checked(supabase.from('listings').update({status:'pending_review'}).eq('id',created).eq('status','draft').select('id').single());
      created=null;
      onCreated();
      onNotice('Your listing has been submitted for review. It will appear publicly after approval.');
      onClose();
    } catch(err) {
      let cleanup=''; if(created){try{if(paths.length)await checked(supabase.storage.from('listing-images').remove(paths));}catch{cleanup=' Photo cleanup failed.';}try{await checked(supabase.from('listings').delete().eq('id',created));}catch{cleanup+=' Listing cleanup failed; check My listings before retrying.';}} setError((err.message||'Could not submit your listing.')+cleanup);
    } finally {setBusy(false);}
  }
  return <div className="wrap merk-form-page"><form className="listing-modal merk-page-form" onSubmit={submit} noValidate>
    <button type="button" className="plain" disabled={busy} onClick={onClose}>← Back</button>
    <div className="eyebrow dark">SELL ON MERK</div><h2>Post your listing here</h2>
    <p className="muted">Your listing will be checked by MERK before it appears to buyers.</p>
    <label>Product or service title:<input name="title" required minLength="5" maxLength="120" placeholder="e.g. Samsung Galaxy S23"/></label>
    <div className="two">
      <label>Price (GH₵):<AmountInput name="price" required placeholder="2,500"/></label>
      <label>Condition:<select name="condition" required><option value="brand_new">Brand new</option><option value="like_new">Like new</option><option value="used">Used</option><option value="refurbished">Refurbished</option><option value="for_rent">For rent</option><option value="service">Service</option></select></label>
    </div>
    {categories.length===0&&<div role="alert">{categoryError||"Loading categories…"} <button type="button" onClick={reloadCategories}>Retry categories</button></div>}
    <label>Category:<select name="category_id" required value={qualityCategory} onChange={e=>{setQualityCategory(e.target.value);setQualityDetails({});}}><option value="" disabled>Choose a category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <div className="two">
      <label>Region:<select name="region" required defaultValue=""><option value="" disabled>Choose region</option>{regions.map(r=><option key={r}>{r}</option>)}</select></label>
      <label>City or town:<input name="city" required placeholder="e.g. Accra"/></label>
    </div>
    {qualityCategory&&<ListingQuality category={categories.find(c=>c.id===qualityCategory)?.name||''} details={qualityDetails} setDetails={setQualityDetails} body={qualityBody} setBody={setQualityBody}/>}
    <label>Area or neighbourhood (optional):<input name="area" placeholder="e.g. Madina"/></label>
    <section className="photo-picker" aria-label="Product photographs">
      <span><Camera size={17}/> Product photographs (up to 10)</span>
      <label className="photo-add"><Plus size={18}/> {photos.length?'Add more photos':'Choose photos'}<input aria-label="Choose product photographs" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy||photos.length>=10} onChange={choosePhotos}/></label>
      <small aria-live="polite">{photos.length} / 10 selected · JPG, PNG or WEBP · 10 MB per original. MERK automatically compresses each photo to 250 KB or less before upload.</small>
      <div className="photo-previews">{photos.map((file,i)=><PhotoPreview key={`${file.name}-${file.size}-${file.lastModified}`} file={file} onRemove={()=>setPhotos(old=>old.filter((_,j)=>j!==i))} busy={busy}/>)}</div>
      {photos.length>0&&<button type="button" disabled={busy} onClick={()=>{setPhotos([]);setError('');}}>Remove all photos</button>}
      {busy&&<small role="status">{progress}</small>}
    </section>
    {error&&<div className="auth-error" role="alert">{error}</div>}
    <label><input type="checkbox" name="policy_confirmation" required/> I confirm this listing follows the <a href="/legal/listing-rules.html" target="_blank" rel="noopener noreferrer">MERK listing rules</a> and I have permission to use its images.</label>
    <button className="sell submit" type="submit" disabled={busy}>{busy?'Submitting your listing…':'Submit for review'}</button>
  </form></div>;
}

const consentKey='merk_consent_v1';
const historyKey='merk_history_v1';
function readConsent(){try{return localStorage.getItem(consentKey)||'';}catch{return '';}}
function readHistory(){try{const h=JSON.parse(localStorage.getItem(historyKey)||'{}');return h.expires>Date.now()?{searches:Array.isArray(h.searches)?h.searches.filter(x=>typeof x==='string').slice(0,10):[],views:Array.isArray(h.views)?h.views.filter(x=>typeof x==='string').slice(0,10):[]}:{searches:[],views:[]};}catch{return {searches:[],views:[]};}}
function readResume(){try{const v=JSON.parse(sessionStorage.getItem('merk.resume.v1')||'null');return v?.url===location.pathname+location.search+location.hash?v:{};}catch{return {};}}
const HOME_FEED_BATCH=64;
const isPageReload=performance.getEntriesByType?.('navigation')?.[0]?.type==='reload' || performance.navigation?.type===1;
if(isPageReload){
  if('scrollRestoration' in window.history)window.history.scrollRestoration='manual';
  window.scrollTo({top:0,left:0,behavior:'instant'});
  window.addEventListener('pageshow',()=>{
    window.scrollTo({top:0,left:0,behavior:'instant'});
    if('scrollRestoration' in window.history)window.history.scrollRestoration='auto';
  },{once:true});
}
function App() {
  const installedApp=useInstalledApp();
  const [desktopHero,setDesktopHero]=useState(()=>window.matchMedia('(min-width: 1001px) and (hover: hover) and (pointer: fine)').matches);
  useEffect(()=>{const media=window.matchMedia('(min-width: 1001px) and (hover: hover) and (pointer: fine)');const update=()=>setDesktopHero(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
  const resume=React.useRef(readResume()).current;
  const [consent,setConsent]=useState(readConsent),[cookieOpen,setCookieOpen]=useState(()=>{try{return !readConsent()||!localStorage.getItem("merk_measurement_consent_v2");}catch{return true;}}),[history,setHistory]=useState(()=>readConsent()==='accepted'?readHistory():{searches:[],views:[]});

  function chooseConsent(value){setConsent(value);setCookieOpen(false);try{localStorage.setItem(consentKey,value);localStorage.setItem("merk_measurement_consent_v2",value);if(value==='rejected')localStorage.removeItem(historyKey);}catch{}window.merkMeasurement?.refresh();if(value==='rejected')setHistory({searches:[],views:[]});}
  function remember(kind,value){if(consent!=='accepted'||!value)return;setHistory(old=>{const next={...old,[kind]:[value,...old[kind].filter(x=>x!==value)].slice(0,10)};try{localStorage.setItem(historyKey,JSON.stringify({...next,expires:Date.now()+30*86400000}));}catch{}return next;});}
  function clearHistory(){setHistory({searches:[],views:[]});try{localStorage.removeItem(historyKey);}catch{}}

  const [query,setQuery]=useState(resume.query||''),[category,setCategory]=useState(resume.category||'All categories'),[location,setLocation]=useState(resume.location||'All Ghana');
  const [expandedCats,setExpandedCats]=useState(false);
  const [feedLimit,setFeedLimit]=useState(HOME_FEED_BATCH);
  const [hasMoreFeed,setHasMoreFeed]=useState(true);
  const feedCursor=React.useRef(null), feedBusy=React.useRef(false);
  const [menu,setMenu]=useState(false),[listings,setListings]=useState([]),[categories,setCategories]=useState([]);
  const [categoryError,setCategoryError]=useState('');
  const [notice,setNotice]=useState(''),[authOpen,setAuthState]=useState(()=>new URLSearchParams(window.location.search).get("panel")==="auth"),[listingOpen,setListingState]=useState(()=>new URLSearchParams(window.location.search).get("panel")==="sell");
  useEffect(()=>{if(!notice)return;const timer=window.setTimeout(()=>setNotice(''),5000);return()=>window.clearTimeout(timer);},[notice]);
  const [account,setAccount]=useState(()=>new URLSearchParams(window.location.search).get('page')==='messages'?(new URLSearchParams(window.location.search).get('conversation')?{id:new URLSearchParams(window.location.search).get('conversation')}:'messages'):new URLSearchParams(window.location.search).get('page')==='account'?(new URLSearchParams(window.location.search).get('tab')||'overview'):null),[detailId,setDetailId]=useState(()=>new URLSearchParams(window.location.search).get('listing')),[saved,setSaved]=useState([]),[actionBusy,setActionBusy]=useState(false);
  const [session,setSession]=useState(null),[loading,setLoading]=useState(true),[loadError,setLoadError]=useState('');
  const safety=useAccountSafety(session?.user);
  function readSearch(){const p=new URLSearchParams(window.location.search);return p.get('page')==='search'?{q:p.get('q')||'',category:canonicalCategory(p.get('category')||'All categories'),location:p.get('region')||'All Ghana'}:null;}
  const [searchCriteria,setSearchCriteria]=useState(readSearch);
  function openSearch(q,cat='All categories',region='All Ghana'){cat=canonicalCategory(cat);q=q.trim().slice(0,120);if(!q&&cat==='All categories'&&region==='All Ghana')return;if(q)remember('searches',q);const url=new URL(window.location.href);url.search='';url.hash='';url.searchParams.set('page','search');url.searchParams.set('q',q);url.searchParams.set('category',cat);url.searchParams.set('region',region);window.history.pushState(null,'',url);syncPanels();setSearchCriteria({q,category:cat,location:region});setDetailId(null);setAccount(null);window.scrollTo(0,0);}
  const [help,setHelpState]=useState(()=>new URLSearchParams(window.location.search).get('panel')==='help'),[anchor,setAnchor]=useState(null);
  function syncPanels(){const panel=new URLSearchParams(window.location.search).get('panel');setAuthState(panel==='auth');setListingState(panel==='sell');setHelpState(panel==='help');setMenu(false);}
  function togglePanel(name,open){const url=new URL(window.location.href);if(open){if(url.searchParams.get('panel')===name)return;url.searchParams.set('panel',name);window.history.pushState({merkPanel:name},'',url);}else{if(url.searchParams.get('panel')!==name)return;if(window.history.state?.merkPanel===name){window.history.back();return;}url.searchParams.delete('panel');window.history.replaceState(null,'',url);}syncPanels();}
  const setAuthOpen=open=>togglePanel('auth',open),setListingOpen=open=>togglePanel('sell',open),setHelp=open=>togglePanel('help',open);

  function navigate(e,target){e?.preventDefault();setMenu(false);setSearchCriteria(null);setQuery('');setCategory('All categories');setAccount(null);setDetailId(null);const url=new URL(window.location.href);url.searchParams.delete('panel');url.searchParams.delete('listing');url.searchParams.delete('page');url.searchParams.delete('conversation');url.searchParams.delete('tab');url.searchParams.delete('savedFrom');['q','category','region'].forEach(k=>url.searchParams.delete(k));url.hash=target==='categories'||target==='listings'?target:'';window.history.pushState(null,'',url);syncPanels();setAnchor({target});}
  useEffect(()=>{if(!anchor)return;const el=document.getElementById(anchor.target);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});else window.scrollTo(0,0);},[anchor]);
  useEffect(()=>{if(!help)return;const fn=e=>{if(e.key==='Escape')setHelp(false);};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn);},[help]);
  const scrollBefore=React.useRef(0);
  const browseAnchor=React.useRef('#listings');
  function setDetail(p){
    if(p){if(!detailId){scrollBefore.current=window.scrollY;browseAnchor.current=window.location.hash||'#listings';}remember('views',p.id);const url=new URL(window.location.href);url.search='';url.searchParams.set('listing',p.id);url.hash='';window.history.pushState({merkListing:true},'',url);syncPanels();setDetailId(p.id);window.scrollTo(0,0);}
    else if(detailId){if(window.history.state?.merkListing){window.history.back();return;}const url=new URL(window.location.href);url.searchParams.delete('listing');url.hash=browseAnchor.current;window.history.replaceState(null,'',url);setDetailId(null);requestAnimationFrame(()=>window.scrollTo(0,scrollBefore.current));}
  }
  useEffect(()=>{const sync=()=>{syncPanels();setSearchCriteria(readSearch());const id=new URLSearchParams(window.location.search).get('listing');const params=new URLSearchParams(window.location.search);setAccount(params.get('page')==='messages'?(params.get('conversation')?{id:params.get('conversation')}:'messages'):params.get('page')==='account'?(params.get('tab')||'overview'):null);setDetailId(id);if(id||['account','messages'].includes(params.get('page')))window.scrollTo(0,0);else requestAnimationFrame(()=>window.scrollTo(0,scrollBefore.current));};window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync);},[]);
  async function loadCategories() {
    setCategoryError('');
    if(!supabase) {setCategoryError('Database connection is not configured.');return;}
    const {data,error}=await publicSupabase.from('categories').select('id,name,slug').eq('is_active',true).order('sort_order');
    if(error) {logPublicError('categories',error);setCategoryError(error.message);return;}
    if(!data?.length)setCategoryError('No active categories returned by the database.');
    setCategories(data||[]);
  }
  async function loadListings(append=false) {
    if(feedBusy.current)return;
    if(!supabase) {setLoadError('MERK database connection is not configured.');setLoading(false);return;}
    feedBusy.current=true;setLoading(true);setLoadError('');
    try {
    let request=publicSupabase.from('listings')
      .select('id,seller_id,title,description,price,currency,condition,region,city,area,created_at,categories(name),listing_images(storage_path,sort_order)')
       .eq('status','active').order('created_at',{ascending:false}).order('id',{ascending:false}).limit(HOME_FEED_BATCH);
    const cursor=append?feedCursor.current:null;
    if(cursor)request=request.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
    const {data,error}=await request;
    if(error) {logPublicError('listings',error);setLoadError(error.message);setLoading(false);return;}
    const items=(data||[]).map(item=>{
      const sorted=(item.listing_images||[]).sort((a,b)=>a.sort_order-b.sort_order);
      const image=sorted[0]?.storage_path ? listingPhotoUrl(sorted[0].storage_path) : null;
      return {...item,category:item.categories?.name||'Other',location:[item.area,item.city,item.region].filter(Boolean).join(', '),image};
    });
    feedCursor.current=items.at(-1)||cursor;setHasMoreFeed(items.length===HOME_FEED_BATCH);
    setListings(old=>append?[...old,...items.filter(item=>!old.some(p=>p.id===item.id))]:items);
    if(append)setFeedLimit(n=>n+HOME_FEED_BATCH);
    } catch(error){logPublicError('listings',error);setLoadError(error.message||'Unable to load listings');} finally {feedBusy.current=false;setLoading(false);}
  }
  useEffect(()=>{
    if(!supabase) {setLoading(false);setLoadError('MERK database connection is not configured.');setCategoryError('Database connection is not configured.');return;}
    // INITIAL_SESSION restores persisted auth; subsequent events keep it current.
    // A single subscription avoids an older getSession result overwriting a newer event.
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>setSession(next));
    loadCategories();loadListings();
    return ()=>subscription.unsubscribe();
  },[]);
  const visible=useMemo(()=>listings.filter(x=>(category==='All categories'||canonicalCategory(x.category)===canonicalCategory(category))&&(!query||matchMedia('(max-width:760px)').matches||(`${x.title} ${x.location} ${x.category} ${x.description||''}`).toLowerCase().includes(query.toLowerCase()))&&(location==='All Ghana'||x.location.toLowerCase().includes(location.toLowerCase()))).sort((a,b)=>{if(consent!=='accepted')return 0;const score=x=>history.views.reduce((n,id)=>n+(listings.find(p=>p.id===id)?.category===x.category?1:0),0)+history.searches.reduce((n,q)=>n+(x.title.toLowerCase().includes(q.toLowerCase())?1:0),0);return score(b)-score(a);}),[listings,category,query,location,consent,history]);
  async function loadSaved(){if(!session){setSaved([]);return;}try{const data=await checked(supabase.from('favorites').select('listing_id').eq('user_id',session.user.id));setSaved(data.map(x=>x.listing_id));}catch(e){setNotice(e.message);}}
  useEffect(()=>{if(!session)setSaved([]);else loadSaved();},[session?.user?.id]);
  useEffect(()=>{const save=()=>{try{sessionStorage.setItem('merk.resume.v1',JSON.stringify({url:window.location.pathname+window.location.search+window.location.hash,query,category,location,listingOpen,scroll:window.scrollY}));}catch{}};save();window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',save);return()=>{window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',save);};},[query,category,location,listingOpen,account,detailId,searchCriteria]);
  const restored=React.useRef(false);useEffect(()=>{if(!loading&&!restored.current){restored.current=true;if(isPageReload)requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));else if(resume.scroll)requestAnimationFrame(()=>window.scrollTo(0,resume.scroll));}},[loading]);
  const [reviewNotices,setReviewNotices]=useState([]);
  useEffect(()=>{let live=true;setReviewNotices([]);if(!session)return;checked(supabase.from('listing_decisions').select('listing_id,reason').eq('seller_id',session.user.id)).then(rows=>{if(live)setReviewNotices(rows||[]);}).catch(()=>{});return()=>{live=false;};},[session?.user?.id]);
  async function action(fn){if(actionBusy)return;if(!session){setAuthOpen(true);return;}setActionBusy(true);try{await fn();}catch(e){setNotice(e.message);}finally{setActionBusy(false);}}
  function favorite(p){action(async()=>{const uid=session.user.id;if(saved.includes(p.id))await checked(supabase.from('favorites').delete().eq('user_id',uid).eq('listing_id',p.id));else await checked(supabase.from('favorites').insert({user_id:uid,listing_id:p.id}));await loadSaved();});}
  function openAccount(tab,savedFrom='account'){if(tab==='messages'){openInbox();return;}const url=new URL(window.location.href);url.search='';url.hash='';url.searchParams.set('page','account');url.searchParams.set('tab',tab);if(tab==='favorites'&&savedFrom==='home')url.searchParams.set('savedFrom','home');window.history.pushState(null,'',url);syncPanels();setSearchCriteria(null);setDetailId(null);setAccount(tab);setMenu(false);window.scrollTo(0,0);}
  function openInbox(row){setSearchCriteria(null);setMenu(false);setAccount(row||'messages');const url=new URL(window.location.href);url.searchParams.delete('panel');url.searchParams.delete('listing');['tab','savedFrom','q','category','region'].forEach(k=>url.searchParams.delete(k));url.searchParams.set('page','messages');url.searchParams.delete('conversation');if(row?.id)url.searchParams.set('conversation',row.id);url.hash='';window.history.pushState(null,'',url);syncPanels();setDetailId(null);window.scrollTo(0,0);}
  function contact(p){action(async()=>{const uid=session.user.id;if(uid===p.seller_id)throw new Error('This is your own listing.');let row=await checked(supabase.from('conversations').select('id').eq('listing_id',p.id).eq('buyer_id',uid).eq('seller_id',p.seller_id).maybeSingle());if(!row)row=await checked(supabase.from('conversations').insert({listing_id:p.id,buyer_id:uid,seller_id:p.seller_id}).select('id').single());openInbox(row);});}
  function report(p){action(async()=>{const reason=window.prompt('Why are you reporting this listing? Do not include private information.');if(!reason?.trim())return;await checked(supabase.from('reports').insert({reporter_id:session.user.id,listing_id:p.id,reported_user_id:p.seller_id,reason:reason.trim().slice(0,500)}));setNotice('Report sent to MERK.');setDetail(null);});}
  async function logout(){clearHistory();setAccount(null);setMenu(false);try{await checked(supabase.auth.signOut());navigate(null,'home');}catch(e){setNotice(e.message);}}
  function openSell() {
    if(!session) {setMenu(false);setListingOpen(true);return;}
    loadCategories();setListingOpen(true);
  }
  const renderCard=(p,index=99)=><ListingCard key={p.id}><div className="product-photo"><a className="merk-photo-link" href={`/?listing=${encodeURIComponent(p.id)}`} aria-label={`View ${p.title}`} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();setDetail(p);}}>{p.image?<ListingPhoto key={p.image} eager={index<4} src={p.image} alt={p.title}/>:<span className="photo-emoji"><Package size={48}/></span>}</a><button className="heart" title="Save listing" disabled={actionBusy} aria-pressed={saved.includes(p.id)} onClick={()=>favorite(p)}><Heart size={18} fill={saved.includes(p.id)?'currentColor':'none'}/></button></div><div className="product-info"><small>{p.category} · {conditionLabels[p.condition]||p.condition}</small><h3><a className="plain product-title" href={`/?listing=${encodeURIComponent(p.id)}`} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();setDetail(p);}}>{p.title}</a></h3><strong>{money(p.price)}</strong><div className="product-bottom"><span><MapPin size={13}/>{p.location}</span><button title="Contact seller" disabled={actionBusy} onClick={()=>contact(p)}><MessageCircle size={17}/></button></div></div></ListingCard>;
  const categoryList=categories.length?uniqueCategories(categories).map(c=>[c.name,categoryIcons[c.name]||Package]):[];
  const protectHomepage = !account && !detailId && !searchCriteria;
  useEffect(() => {
    if (!protectHomepage) return;
    const root = document.getElementById('root');
    const protectedArea = '#root > header, #root > main, #root > .merk-invite, #root > .merk-footer';
    const allowed = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="dialog"], [data-allow-copy]';
    const isAllowed = node => (node instanceof Element ? node : node?.parentElement)?.closest(allowed);
    function onCopy(event) {
      if (isAllowed(event.target)) return;
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.rangeCount) return;
      if (isAllowed(selection.anchorNode) && isAllowed(selection.focusNode)) return;
      const range = selection.getRangeAt(0);
      if ([...document.querySelectorAll(protectedArea)].some(el => range.intersectsNode(el))) {
        event.preventDefault();
      }
    }
    function onDrag(event) {
      if (event.target instanceof Element && event.target.closest(protectedArea) &&
          event.target.closest('img') && !isAllowed(event.target)) event.preventDefault();
    }
    root.classList.add('merk-protect-home');
    document.addEventListener('copy', onCopy);
    document.addEventListener('dragstart', onDrag);
    return () => {
      root.classList.remove('merk-protect-home');
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('dragstart', onDrag);
    };
  }, [protectHomepage]);
  const appScroll=useAppScroll(installedApp&&!account&&!detailId&&!authOpen&&!listingOpen&&!help&&!cookieOpen&&!menu&&!safety?.status,searchCriteria);
  if(safety&&['restricted','suspended','banned'].includes(safety.status))return <SafetyNotice record={safety} onLogout={logout}/>;
  return <>
    {safety?.status==='warned'&&<div className="merk-safety-warning" role="alert">Account warning: {safety.reason} · <a href="/legal/terms.html">Marketplace rules</a></div>}
    <header><div className="top wrap"><a className="logo" href="#" onClick={e=>navigate(e,'home')}><span>MERK</span><b>.</b></a><div className="tagline">Ghana’s marketplace</div><nav><a href="#categories" onClick={e=>navigate(e,'categories')}>Categories</a><a href="#how" onClick={e=>{e.preventDefault();setMenu(false);setHelp(true);}}>How it works</a></nav><div className="actions">{session&&<button className="plain" onClick={()=>openAccount('overview')}>My MERK</button>}{session&&<button className="plain" onClick={()=>openInbox()}>Messages</button>}<button className="plain signin" onClick={()=>session?logout():setAuthOpen(true)}>{session?'Sign out':'Sign up / Sign in'}</button><button className="sell" onClick={openSell}><Plus size={17}/> Sell on MERK</button></div>{session&&<HeaderAvatar key={session.user.id} user={session.user} onClick={()=>{setMenu(false);openAccount('profile');}}/>}<button className="mobile-menu" aria-label={menu?"Close navigation":"Open navigation"} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>{!session&&<button className="sell mobile-auth" onClick={()=>{setMenu(false);setAuthOpen(true);}}>Sign in / Sign up</button>}</div>{menu&&<div className="mobile-nav"><a href="#categories" onClick={e=>navigate(e,'categories')}>Categories</a><a href="#how" onClick={e=>{e.preventDefault();setMenu(false);setHelp(true);}}>How it works</a>{session&&<button className="plain" onClick={logout}>Sign out</button>}{session&&<button className="plain" onClick={()=>openAccount('overview')}>My MERK</button>}{session&&<button className="plain" onClick={()=>openInbox()}>Messages</button>}<button className="plain" onClick={()=>{setMenu(false);openSell();}}>Sell on MERK</button>{installedApp&&<><button className="plain" onClick={()=>{setMenu(false);setCookieOpen(true);}}>Privacy settings</button><a href="/legal/terms.html">Terms of Use</a><a href="/legal/privacy.html">Privacy Policy</a><a href="/help/faq.html">FAQ</a></>}</div>}</header>
    <AppRefreshIndicator distance={appScroll.distance} refreshing={appScroll.refreshing}/>
    {!installedApp && <InstallApp visible={!account && !detailId && !searchCriteria}/>}
    <React.Suspense fallback={<main className="wrap merk-route-loading" role="status">Loading page…</main>}>
    {listingOpen&&!session ? <main className="wrap merk-form-page"><button className="plain" onClick={()=>setListingOpen(false)}>← Back</button><h1>Sell on MERK for free</h1><p>Explore the selling process before creating an account. There are no listing fees or sales commissions.</p><h2>Prepare your listing</h2><ol><li>Choose a category and write an accurate title and description.</li><li>Set your price in Ghana cedis and specify your location.</li><li>Prepare original photographs and disclose any defects.</li><li>Create an account when ready and submit for moderation.</li></ol><p>Buyers contact sellers directly. MERK does not process payments. Only approved listings appear publicly.</p><p><a href="/guides/selling-guide.html">Read the selling guide</a> · <a href="/legal/listing-rules.html">Listing rules</a> · <a href="/legal/terms.html">Terms of use</a></p><button className="sell" onClick={()=>setAuthOpen(true)}>Sign in or create an account to post</button> <a href="/browse">Continue browsing</a></main> : listingOpen&&session ? <ListingModal installedApp={installedApp} onClose={()=>setListingOpen(false)} onCreated={loadListings} onNotice={setNotice} categories={categories} categoryError={categoryError} reloadCategories={loadCategories}/> : account==='clients'&&session ? <Clients user={session.user} onClose={()=>openAccount('overview')} onInbox={openInbox}/> : account==='buyer-requests' ? <main className="wrap merk-request-page"><button className="detail-back" onClick={()=>session?openAccount('overview'):navigate(null,'home')}>{session?'← Back':'← Back to Home'}</button><BuyerRequests key={session?.user?.id||"guest"} user={session?.user} onSignIn={()=>setAuthOpen(true)} onOpen={setDetail}/></main> : account&&typeof account==='string'&&account!=='messages' ? (session?<Account installedApp={installedApp} key={session.user.id+':'+account} user={session.user} initial={account} onClose={()=>navigate(null,'home')} onSell={openSell} onTab={openAccount} onBack={()=>account==='favorites'&&new URLSearchParams(window.location.search).get('savedFrom')==='home'?navigate(null,'home'):openAccount('overview')} onChanged={()=>{loadSaved();loadListings();}}/>:<main className="wrap"><p>Sign in to access My MERK.</p><button className="sell" onClick={()=>setAuthOpen(true)}>Sign in</button></main>) : session&&account&&(account==='messages'||typeof account==='object') ? <Inbox user={session.user} initial={account} onClose={()=>openAccount('overview')}/> : detailId ? <ProductDetail key={detailId} id={detailId} onBack={()=>setDetail(null)} onOpen={setDetail} onContact={contact} onSave={favorite} onReport={report} saved={saved} busy={actionBusy} userId={session?.user?.id} onSignIn={()=>setAuthOpen(true)} onInbox={()=>openInbox()} onNotice={setNotice} onClosed={()=>{loadListings();loadSaved();}}/> : searchCriteria ? <SearchResults criteria={searchCriteria} categories={categories} onSearch={openSearch} onHome={()=>navigate(null,'home')} renderCard={renderCard} onRequest={()=>openAccount('buyer-requests')}/> : <main className="merk-shopping-home">
      <section className="hero"><div className="wrap hero-inner"><div className="eyebrow"><span></span> GHANA’S ONLINE MARKETPLACE</div><h1>Find it. Love it.<br/><em>Make it yours.</em></h1><p>Discover great deals from people and businesses across Ghana. Or turn the things you no longer need into cash.</p><form className="searchbox" onSubmit={e=>{e.preventDefault();openSearch(query,'All categories',location);}}><Search/><MobileSearch value={query} onChange={setQuery} onCategory={name=>openSearch('',name,location)} onPick={q=>openSearch(q,'All categories',location)} categories={categories} region={location} history={history} listings={listings} onView={setDetail} onClear={clearHistory} installed={installedApp}/><LocationPicker value={location} onChange={setLocation} compact/><button type="submit">Search</button></form><div className="merk-search-shortcuts"><button type="button" onClick={()=>openAccount('buyer-requests')}>Request an item <ArrowRight size={14}/></button></div><div className="hero-foot"><span><ShieldCheck size={16}/> Browse with confidence</span><span><MapPin size={16}/> Across all 16 regions</span><span><Heart size={16}/> Deals worth finding</span></div></div>{desktopHero&&!installedApp&&<div className="hero-art" aria-hidden="true"><div className="orb orb1"></div><div className="orb orb2"></div><div className="merk-orbit-wheel" aria-hidden="true"><div className="merk-orbit-slot merk-orbit-car"><div className="merk-orbit-upright"><img src="/hero/orbit-car.webp" alt="" loading="eager" decoding="async"/></div></div><div className="merk-orbit-slot merk-orbit-gamepad"><div className="merk-orbit-upright"><img src="/hero/orbit-gamepad.webp" alt="" loading="eager" decoding="async"/></div></div><div className="merk-orbit-slot merk-orbit-shoes"><div className="merk-orbit-upright"><img src="/hero/orbit-shoes.webp" alt="" loading="eager" decoding="async"/></div></div><div className="merk-orbit-slot merk-orbit-washer"><div className="merk-orbit-upright"><img src="/hero/orbit-washer.webp" alt="" loading="eager" decoding="async"/></div></div><div className="merk-orbit-slot merk-orbit-phones"><div className="merk-orbit-upright"><img src="/hero/orbit-phones.webp" alt="" loading="eager" decoding="async"/></div></div></div><div className="hero-stamp">FIND<br/>BETTER<br/><b>DEALS.</b></div></div>}</section>
      <div className="wrap merk-market-grid">
      <section className="wrap categories" id="categories"><div className="section-head"><div><div className="eyebrow dark">EXPLORE MERK</div><h2><a href="/browse">Categories</a></h2></div><a href="/browse">Browse all <ArrowRight size={16}/></a></div>{categoryError&&<p role="alert">Categories are temporarily unavailable. <button onClick={loadCategories}>Retry categories</button></p>}<div className="cat-grid">{categoryList.slice(0,expandedCats?undefined:8).map(([name,Icon])=><a className={'cat '+(category===name?'selected':'')} key={name} href={`/browse/category/${encodeURIComponent(name)}`} onClick={e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();openSearch('',name,location);}}><span className="category-art" aria-hidden="true" style={{backgroundPosition:`${((categoryArt[name]??42)%8)*100/7}% ${Math.floor((categoryArt[name]??42)/8)*100/5}%`}}/><b>{name}</b></a>)}</div>{categoryList.length>8&&<button className="category-expand" aria-expanded={expandedCats} onClick={()=>setExpandedCats(v=>!v)}>{expandedCats?"Show fewer categories":"See all categories"} <ChevronDown size={16} style={{transform:expandedCats?"rotate(180deg)":"none"}}/></button>}</section>
      <section className="list-section" id="listings"><div className="wrap"><div className="section-head"><div><div className="eyebrow dark">THE LATEST FINDS</div><h2>{category==='All categories'?'Fresh on MERK':category}</h2><p className="muted">Live listings approved for buyers across Ghana.</p></div><div className="filter merk-home-category-filter"><SlidersHorizontal size={16}/><select aria-label="Filter by category" value={category} onChange={e=>openSearch(query,e.target.value,location)}><option>All categories</option>{categories.map(c=><option key={c.id}>{c.name}</option>)}</select><ChevronDown size={14}/></div></div>
        {loadError&&<div className="auth-error" role="alert">Marketplace is temporarily unavailable. <button onClick={()=>loadListings(Boolean(feedCursor.current))}>Retry</button></div>}
        <ListingGrid items={visible.slice(0,feedLimit)} renderCard={renderCard}/>
        {visible.length>feedLimit&&<button type="button" className="category-expand merk-feed-more" onClick={()=>setFeedLimit(n=>n+HOME_FEED_BATCH)}>Show more listings</button>}
        {hasMoreFeed&&feedLimit>=visible.length&&!loading&&<button type="button" className="category-expand merk-feed-more" onClick={()=>loadListings(true)}>Load more listings</button>}
        {loading&&<div className="empty"><Package size={34}/><h3>Loading live listings…</h3><p>Connecting to the MERK marketplace.</p></div>}
        {!loading&&!loadError&&visible.length===0&&<div className="empty"><Package size={34}/><h3>{listings.length?"No matching listings":"No live listings yet"}</h3><p>{listings.length?"Try different search filters.":"Be one of the first sellers to publish on MERK."}</p><button className="sell" onClick={listings.length?()=>{setQuery('');setCategory('All categories');setLocation('All Ghana');}:openSell}>{listings.length?"Clear filters":"Start selling"}</button></div>}
      </div></section>

      </div>
      {!installedApp && <>
      <SeasonalDeals key={session?.user?.id||"guest"} user={session?.user} onOpen={setDetail}/>
      {consent==='accepted'&&(history.searches.length>0||history.views.length>0)&&<section className="wrap merk-history"><h3>Your recent activity</h3>{history.searches.map(q=><button type="button" key={q} onClick={()=>{openSearch(q,'All categories',location);}}>{q}</button>)}{history.views.map(id=>{const p=listings.find(x=>x.id===id);return p?<button type="button" key={id} onClick={()=>setDetail(p)}>{p.title}</button>:null;})}<button type="button" onClick={clearHistory}>Clear history</button></section>}


      <section className="wrap how" aria-labelledby="merk-guides-heading"><h2 id="merk-guides-heading">Buying and selling guides</h2><p><a href="/browse">Browse all public categories and regions</a> · <a href="/guides/selling-guide.html">Learn how to sell for free</a></p><p>Compare offers, inspect second-hand goods and learn how to trade safely in Ghana. MERK connects buyers and sellers directly; payments and delivery are agreed between them.</p><div className="steps"><div><h3><a href="/guides/used-phones.html">Buying a used phone</a></h3><p>Check battery, account locks and condition before paying.</p></div><div><h3><a href="/guides/used-cars.html">Inspecting a used car</a></h3><p>Plan an independent inspection and verify documents.</p></div><div><h3><a href="/guides/safe-payments.html">Safe payments</a></h3><p>Verify mobile money receipts and avoid advance-fee scams.</p></div></div><p><a href="/guides/">Read all buying and selling guides</a></p></section>
      <section className="sell-banner"><div className="wrap banner-inner"><div><div className="eyebrow">YOUR NEXT CUSTOMER IS HERE</div><h2>That thing you’re not using?<br/><em>Someone needs it.</em></h2><p>List it on MERK and connect with buyers across Ghana.</p><button className="sell light" onClick={openSell}><Plus size={17}/> Start selling for free</button></div><div className="banner-illustration">📦<span>↗</span></div></div></section>
      <section className="wrap how" id="how"><div className="eyebrow dark">SIMPLE BY DESIGN</div><h2>Good deals. No complicated steps.</h2><div className="steps"><div><span>01</span><h3>Find your thing</h3><p>Search available listings by category and location.</p></div><div><span>02</span><h3>Talk to the seller</h3><p>Ask questions, request details and agree on a fair price.</p></div><div><span>03</span><h3>Make it yours</h3><p>Meet safely, inspect your item and complete your deal directly.</p></div></div></section>
      </>}
    </main>}
    </React.Suspense>
    {help&&<div className="merk-help-overlay" onClick={()=>setHelp(false)}><section role="dialog" aria-modal="true" aria-label="How MERK works" onClick={e=>e.stopPropagation()}><button autoFocus onClick={()=>setHelp(false)}>Back</button><h2>How MERK works</h2><h3>Buying on MERK</h3><p>Search by product, category or region. Compare prices, condition and photographs, then contact the seller using Messages or the available contact details. Inspect goods before paying and never share verification codes.</p><h3>Selling for free</h3><p>Select Sell on MERK, add accurate photos, a description, price and location, and submit for moderation. Manage, edit or close your listings in My MERK. Share approved listings or generate branded promotional images for social media.</p><h3>Buyer requests and offers</h3><p>Select Request an item near the search bar to save a product request with your budget, location and preferred condition. Return to see matching approved listings. Seasonal deals and Friday offers appear during campaign periods; sellers choose their own offer prices. Matching offer notices appear on the homepage while it is open.</p><h3>Messages and safety</h3><p>Open Messages to view conversations and reply to buyers or sellers. Report suspicious listings. MERK connects buyers and sellers directly and does not process their payments.</p><h3>Install the app</h3><p>Visit <a href="/download">Download MERK app</a> for Android APK and browser installation instructions for Android, iPhone and computers. Use your existing account on the website or app.</p></section></div>}
    {!installedApp && !account && !detailId && !searchCriteria && <InviteFriends />}
    {!installedApp && <Footer navigate={navigate} onSell={openSell} onCookies={()=>setCookieOpen(true)} onReport={()=>{setNotice('Open the relevant listing and use Report listing.');navigate(null,'listings');}}/>}

    {session&&reviewNotices.length>0&&<aside className="merk-review-notice" role="status"><b>MERK listing review update</b><p>{reviewNotices.length} declined listing(s). Open My listings to read the private reasons.</p><button className="plain" onClick={()=>{openAccount('listings');setReviewNotices([]);}}>View My listings</button><button className="plain" onClick={()=>setReviewNotices([])}>Dismiss</button></aside>}

    {installedApp && !authOpen && !listingOpen && !help && !cookieOpen && <AppNavigation hidden={appScroll.hidden} active={account==='favorites'?'saved':account==='messages'||(account&&typeof account==='object')?'messages':account?'profile':'home'} onHome={()=>navigate(null,'home')} onSaved={()=>session?openAccount('favorites','home'):setAuthOpen(true)} onSell={openSell} onMessages={()=>session?openInbox():setAuthOpen(true)} onProfile={()=>session?openAccount('overview'):setAuthOpen(true)}/>}
    {authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onNotice={setNotice}/>}

    {cookieOpen&&<aside className="merk-cookie" aria-label="Cookie preferences"><h3>Your privacy on MERK</h3><p>Essential storage keeps MERK working. Optional cookies enable Google Analytics to measure public page visits and remember recent searches and viewed listings for up to 30 days after your last activity. Advertising is not enabled by this choice. Rejecting it does not prevent buying or selling.</p><div className="merk-cookie-actions"><button type="button" onClick={()=>chooseConsent('accepted')}>Accept cookies</button><button type="button" onClick={()=>chooseConsent('rejected')}>Reject cookies</button></div><small>{installedApp?"Change your choice in the menu under Privacy settings.":"Change your choice in the footer."} <a href="/legal/cookies.html">Cookie policy</a> · <a href="/legal/privacy.html">Privacy policy</a></small></aside>}
    <div className="toast" role="status" aria-live="polite">{notice&&<span>{notice} <button type="button" className="merk-toast-dismiss" aria-label="Dismiss notification" onClick={()=>setNotice('')}><X size={16}/></button></span>}</div>
  </>;
}
createRoot(document.getElementById('root')).render(recoveryRoute ? <ResetPassword/> : <App/>);

if(import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/merk-app-sw.js').catch(console.warn));
