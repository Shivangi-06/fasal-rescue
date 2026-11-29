// Turn a camera/gallery photo into a small JPEG before upload: phone photos are
// often 4–8 MB, which is slow on rural networks. 1280 px is plenty to read a leaf or a notice.

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('unreadable')); };
    img.src = url;
  });
}

function toJpeg(img, maxSide, quality) {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // transparent PNGs become white, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

/** @returns {Promise<{ image: string, thumb: string }>} data URLs */
export async function preparePhoto(file) {
  if (!file || !file.type?.startsWith('image/')) throw new Error('not_image');
  const img = await loadImage(file);
  return { image: toJpeg(img, 1280, 0.82), thumb: toJpeg(img, 220, 0.7) };
}
