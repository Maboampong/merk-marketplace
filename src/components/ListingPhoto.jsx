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

// Mobile masonry keeps DOM order, links and keyboard navigation intact.
export function ListingCard({children}) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const card = ref.current;
    if (!card || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const span = String(Math.ceil(card.getBoundingClientRect().height) + 6);
      if (card.style.getPropertyValue('--merk-card-span') !== span) card.style.setProperty('--merk-card-span', span);
      card.parentElement?.classList.add('merk-measured-grid');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    return () => observer.disconnect();
  }, []);
  return <article ref={ref} className="product merk-feed-card">{children}</article>;
}
