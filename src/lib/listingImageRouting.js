export const IMAGE_WORKER = 'https://merk-image-cache.chesterman062.workers.dev';
const validPath = /^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/i;
export function routedListingImage(path, direct, origin = IMAGE_WORKER) {
  if (!validPath.test(path) || origin === 'off') return direct;
  try { const u = new URL(origin); if (u.protocol === 'https:') return new URL('/listing-images/' + path, u).href; } catch {}
  return direct;
}
export function fallbackListingImage(event, supabaseUrl, origin = IMAGE_WORKER) {
  const img = event.currentTarget;
  try {
    const failed = new URL(img.src), worker = new URL(origin);
    if (failed.origin !== worker.origin || !failed.pathname.startsWith('/listing-images/')) return;
    const path = failed.pathname.slice('/listing-images/'.length);
    if (!validPath.test(path)) return;
    img.src = new URL('/storage/v1/object/public/listing-images/' + path, supabaseUrl).href;
  } catch {}
}
