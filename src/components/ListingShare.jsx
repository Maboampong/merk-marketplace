import {listingPhotoFallback} from '../lib/supabase.js';
import React,{useEffect,useRef,useState} from 'react';
export default function ListingShare({item,image,onClose}){
 const dialog=useRef(null),[file,setFile]=useState(null),[notice,setNotice]=useState(''),[loading,setLoading]=useState(Boolean(image));
 const url=`https://www.merkmarketplace.com/share/${encodeURIComponent(item.id)}`;
 const caption=`${item.title} – GH₵ ${Number(item.price).toLocaleString('en-GH')}\n${[item.city,item.region].filter(Boolean).join(', ')}\n${url}`;
 useEffect(()=>{const node=dialog.current;node.showModal();node.scrollTop=0;return()=>{if(node.open)node.close();};},[]);
 useEffect(()=>{if(!image)return;const controller=new AbortController();fetch(image,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.blob()}).then(blob=>{if(!['image/jpeg','image/png','image/webp'].includes(blob.type))throw Error();setFile(new File([blob],`merk-listing.${({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[blob.type]}`,{type:blob.type}));}).catch(e=>{if(e.name!=='AbortError')setNotice('Photo download unavailable. You can still share the link.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort();},[image]);
 async function copy(text){try{await navigator.clipboard.writeText(text);setNotice('Copied.');}catch{setNotice('Select and copy the link below.');}}
 async function nativePhoto(){try{await navigator.share({files:[file],title:item.title,text:caption});}catch(e){if(e.name!=='AbortError')setNotice('Photo sharing unavailable. Save the photo instead.');}}
 function save(){const object=URL.createObjectURL(file);const a=document.createElement('a');a.href=object;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(object),30000);}
 async function poster(){try{const c=document.createElement('canvas');c.width=1080;c.height=1080;const x=c.getContext('2d');x.fillStyle='#101820';x.fillRect(0,0,1080,1080);x.fillStyle='#f3aa36';x.font='bold 64px sans-serif';x.fillText('MERK.',48,85);if(file){const im=await createImageBitmap(file);const scale=Math.min(984/im.width,600/im.height);x.drawImage(im,(1080-im.width*scale)/2,115+(600-im.height*scale)/2,im.width*scale,im.height*scale);im.close();}x.fillStyle='white';x.font='bold 44px sans-serif';let line='',y=770;for(const word of item.title.split(/\s+/)){if(x.measureText(line+' '+word).width>980){x.fillText(line,48,y,980);y+=52;line=word;if(y>822)break;}else line+=(line?' ':'')+word;}if(y<=822)x.fillText(line,48,y,980);x.fillStyle='#f3aa36';x.font='bold 54px sans-serif';x.fillText('GH₵ '+Number(item.price).toLocaleString('en-GH'),48,930,980);x.fillStyle='white';x.font='32px sans-serif';x.fillText('merkmarketplace.com • Find better deals',48,1010,980);c.toBlob(blob=>{if(!blob){setNotice('Could not create poster.');return;}const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='merk-promotion.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);},'image/png');}catch{setNotice('Could not create poster. Try sharing the link instead.');}}
 const canPhoto=Boolean(file&&navigator.canShare?.({files:[file]}));
 const links=[['Facebook','https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)],['WhatsApp','https://wa.me/?text='+encodeURIComponent(caption)],['Telegram','https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(item.title)],['X','https://twitter.com/intent/tweet?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(item.title)]];
 return <dialog ref={dialog} className="merk-share-dialog" onCancel={onClose} onClick={e=>{if(e.target===dialog.current)onClose()}} aria-labelledby="merk-share-heading">
 <style>{`
 dialog.merk-share-dialog {position:fixed;inset:0;margin:auto;width:min(460px,calc(100% - 24px));max-width:none;max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);box-sizing:border-box;padding:0;border:1px solid #e0e4e7;border-radius:16px;background:#fff;color:#101820;overflow:auto;overscroll-behavior:contain;box-shadow:0 16px 60px #10182033;}
 .merk-share-dialog::backdrop {background:#10182080;}
 .merk-share-dialog .ms-header {position:sticky;top:0;z-index:1;background:#fff;display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e6e8eb;gap:12px;}
 .merk-share-dialog .ms-header h2 {font-size:19px;line-height:1.3;margin:0;color:#101820;}
 .merk-share-dialog .ms-body {padding:16px 18px;display:grid;gap:14px;}
 .merk-share-dialog .ms-preview {display:flex;align-items:center;gap:14px;min-width:0;background:#f5f6f7;border-radius:12px;padding:10px;}
 .merk-share-dialog .ms-preview img {width:88px;height:88px;object-fit:contain;background:#e9ecef;border-radius:8px;flex:none;}
 .merk-share-dialog .ms-preview h3 {font-size:16px;line-height:1.35;margin:0 0 5px;overflow-wrap:anywhere;}
 .merk-share-dialog .ms-price {color:#956000;font-weight:700;font-size:16px;}
 .merk-share-dialog .ms-grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
 .merk-share-dialog .ms-action,.merk-share-dialog .ms-close {appearance:none;box-sizing:border-box;font:inherit;color:#101820;background:#fff;border:1px solid #dce0e4;border-radius:9px;cursor:pointer;display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;line-height:1.25;}
 .merk-share-dialog .ms-action {min-height:44px;padding:9px 6px;font-size:13px;font-weight:600;width:100%;margin:0;}
 .merk-share-dialog .ms-close {width:36px;height:36px;flex:none;font-size:24px;padding:0;}
 .merk-share-dialog .ms-action:hover:not(:disabled),.merk-share-dialog .ms-close:hover {background:#fff6e5;border-color:#efa92f;}
 .merk-share-dialog .ms-action:focus-visible,.merk-share-dialog .ms-close:focus-visible,.merk-share-dialog input:focus-visible {outline:2px solid #a66b00;outline-offset:2px;}
 .merk-share-dialog .ms-action:disabled {opacity:.5;cursor:not-allowed;}
 .merk-share-dialog .ms-wide {grid-column:1/-1;}
 .merk-share-dialog .ms-note {font-size:12px;line-height:1.5;color:#53606b;margin:0;}
 .merk-share-dialog .ms-link {width:100%;min-width:0;box-sizing:border-box;border:1px solid #dce0e4;border-radius:8px;background:#f5f6f7;padding:10px;font:inherit;font-size:12px;color:#101820;}
 .merk-share-dialog .ms-status {font-size:12px;margin:0;color:#53606b;}
 @media(max-width:360px){.merk-share-dialog .ms-body{padding:12px}.merk-share-dialog .ms-preview img{width:64px;height:64px}.merk-share-dialog .ms-action{font-size:12px}}
 `}</style>
 <header className="ms-header"><h2 id="merk-share-heading">Share listing</h2><button type="button" className="ms-close" autoFocus onClick={onClose} aria-label="Close sharing">×</button></header>
 <div className="ms-body"><div className="ms-preview">{image&&<img onError={listingPhotoFallback} src={image} alt={item.title}/>}<div style={{minWidth:0}}><h3>{item.title}</h3><div className="ms-price">GH₵ {Number(item.price).toLocaleString('en-GH')}</div></div></div>
 <div className="ms-grid">{links.map(([name,href])=><a className="ms-action" key={name} href={href} target="_blank" rel="noopener noreferrer">{name}</a>)}
 <button className="ms-action ms-wide" disabled={loading} onClick={poster}>Download branded advertisement</button><button className="ms-action" onClick={()=>copy(url)}>Copy link</button><button className="ms-action" onClick={()=>copy(caption)}>Copy caption</button>
 {navigator.share&&<button className="ms-action" onClick={async()=>{try{await navigator.share({title:item.title,url})}catch(e){if(e.name!=='AbortError')setNotice('Use Copy link instead.')}}}>More apps</button>}
 <button className={'ms-action'+(!navigator.share?' ms-wide':'')} disabled={!file} onClick={save}>{loading?'Preparing photo…':'Save product image'}</button>
 {canPhoto&&<button className="ms-action ms-wide" onClick={nativePhoto}>Share product image</button>}</div>
 <p className="ms-note">For Instagram or TikTok, share or save the product image and upload it in the app. Copy the caption separately if needed.</p>
 <input className="ms-link" aria-label="Listing link" readOnly value={url} onFocus={e=>e.target.select()}/><p className="ms-status" role="status" hidden={!notice}>{notice}</p></div></dialog>;
}
