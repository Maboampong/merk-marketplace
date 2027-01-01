import React, {useLayoutEffect, useRef, useState} from 'react';
import {listingPhotoFallback} from '../lib/supabase.js';

// Keep the actual img in the DOM so native lazy loading and caching still work.
export function ListingPhoto({src, alt, eager}) {
  const ref = useRef(null);
  const generation = useRef(0);
  const [photo, setPhoto] = useState({ready:false, failed:false, ratio: null});
  async function reveal(img) {
    const ticket = ++generation.current;
    const url = img.currentSrc || img.src;
    if (!img.complete || !img.naturalWidth) return;
    try { if (img.decode) await img.decode(); } catch { /* Some WebViews reject decode after load. */ }
    if (ticket !== generation.current || ref.current !== img || (img.currentSrc || img.src) !== url || !img.complete || !img.naturalWidth) return;
    setPhoto({ready:true, failed:false, ratio:img.naturalWidth / img.naturalHeight});
  }
  useLayoutEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth) reveal(img);
    return () => { generation.current++; };
  }, [src]);
  function failed(event) {
    generation.current++;
    const img = event.currentTarget;
    const previous = img.src;
    listingPhotoFallback(event);
    if (img.src === previous) setPhoto({ready:false, failed:true, ratio:null});
  }
  return <span className="merk-listing-image" data-ready={photo.ready} style={photo.ratio ? {'--merk-photo-ratio':photo.ratio} : undefined}>
    <img ref={ref} src={src} alt={alt} loading={eager?'eager':'lazy'} decoding="async" onLoad={e=>reveal(e.currentTarget)} onError={failed}/>
    {photo.failed && <span className="merk-photo-unavailable">Photo unavailable</span>}
  </span>;
}

// Independent columns avoid shared row heights and keep existing cards mounted when appending.
export function ListingGrid({items, renderCard}) {
  const getCount=()=>window.matchMedia('(max-width:760px)').matches?2:window.matchMedia('(max-width:900px)').matches?3:4;
  const [count,setCount]=useState(getCount);
  useLayoutEffect(()=>{
    const queries=[window.matchMedia('(max-width:760px)'),window.matchMedia('(max-width:900px)')];
    const update=()=>setCount(getCount());
    queries.forEach(q=>q.addEventListener('change',update));
    update();return()=>queries.forEach(q=>q.removeEventListener('change',update));
  },[]);
  const columns=Array.from({length:count},()=>[]);
  items.forEach((item,index)=>columns[index%count].push(renderCard(item,index)));
  return <div className="merk-masonry" style={{'--merk-columns':count}}>{columns.map((cards,i)=><div className="merk-masonry-column" key={i}>{cards}</div>)}</div>;
}
export function ListingCard({children}) {
  return <article className="product merk-feed-card">{children}</article>;
}
