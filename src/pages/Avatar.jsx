import React,{useState,useEffect} from 'react';
import {supabase} from '../lib/supabase';
import {createAvatarCache} from '../lib/avatarCache.js';
const avatarCache = createAvatarCache({
  list: (...args) => supabase.storage.from('profile-photos').list(...args),
  download: (...args) => supabase.storage.from('profile-photos').download(...args)
});
if (supabase) supabase.auth.onAuthStateChange((event) => {if(event === 'SIGNED_OUT') avatarCache.clear();});
function useAvatar(id) {
  const [photo,setPhoto] = useState(null);
  useEffect(() => {
    let live = true, seq = 0, current = '';
    async function load() {
      const n = ++seq;
      try {
        const blob = await avatarCache.load(id);
        if (!live || n !== seq) return;
        if (current) URL.revokeObjectURL(current);
        current = blob ? URL.createObjectURL(blob) : '';
        setPhoto({id,url:current});
      } catch { if(live && n === seq) {if(current) URL.revokeObjectURL(current);current='';setPhoto({id,url:''});} }
    }
    load();window.addEventListener('merk-avatar',load);
    return () => {live=false; if(current) URL.revokeObjectURL(current);window.removeEventListener('merk-avatar',load);};
  },[id]);
  return photo?.id === id ? photo.url : '';
}
export default function Avatar({user}){const url=useAvatar(user.id);const [busy,setBusy]=useState(false);const [msg,setMsg]=useState('');
async function change(file){if(!file)return;setBusy(true);setMsg('');try{if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)throw Error('Choose a JPG, PNG or WebP image under 10 MB.');const bitmap=await createImageBitmap(file);const c=document.createElement('canvas');c.width=c.height=256;const side=Math.min(bitmap.width,bitmap.height);c.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,256,256);bitmap.close();const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.78));if(!blob)throw Error('Could not process photo.');const {error}=await supabase.storage.from('profile-photos').upload(`${user.id}/avatar.jpg`,blob,{upsert:true,contentType:'image/jpeg'});if(error)throw error;avatarCache.set(user.id,blob);window.dispatchEvent(new Event('merk-avatar'));setMsg('Profile picture saved.');}catch(e){setMsg(e.message);}finally{setBusy(false);}}async function remove(){setBusy(true);try{const {error}=await supabase.storage.from('profile-photos').remove([`${user.id}/avatar.jpg`]);if(error)throw error;avatarCache.set(user.id,null);window.dispatchEvent(new Event('merk-avatar'));setMsg('Photo removed.');}catch(e){setMsg(e.message);}finally{setBusy(false);}}return <section className="avatar-settings"><h3>Profile picture</h3>{url?<img className="merk-avatar large" src={url} alt="Your profile"/>:<span className="merk-avatar large">{(user.email||'M')[0].toUpperCase()}</span>}<p>Your photo is private to your account and appears in your navigation.</p><label>Choose a photo:<input id="merk-profile-photo" name="profile_photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{change(e.target.files?.[0]);e.target.value='';}}/></label><button type="button" disabled={busy||!url} onClick={remove}>Remove photo</button><p role="status">{msg}</p></section>}
export function HeaderAvatar({user,onClick}){const url=useAvatar(user.id);return <button className="avatar-button" onClick={onClick} aria-label="Open profile settings" title="Profile settings">{url?<img className="merk-avatar" src={url} alt=""/>:<span className="merk-avatar">{(user.email||'M')[0].toUpperCase()}</span>}</button>}
