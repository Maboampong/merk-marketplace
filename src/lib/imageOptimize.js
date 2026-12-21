export const MAX_STORED_IMAGE_BYTES = 250000;
export async function optimizeListingImage(file) {
  if (!file || !file.size || file.size > 10485760 || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WebP photograph up to 10 MB.');
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    for (const edge of [1280,1080,900,720,600,480]) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      for (const quality of [.82,.72,.62,.52]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve,'image/jpeg',quality));
        if (blob?.type === 'image/jpeg' && blob.size > 0 && blob.size <= 150000) return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:blob.type});
        if (blob?.type === 'image/jpeg' && blob.size <= MAX_STORED_IMAGE_BYTES && blob.size > 0 && quality === .52) return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:blob.type});
      }
    }
    throw new Error('Size target not reached');
  } catch { throw new Error(`Could not optimize ${file.name}. Please choose another photograph or a smaller copy.`); }
  finally { bitmap?.close(); }
}
