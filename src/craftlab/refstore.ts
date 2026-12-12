// Craft Lab: the style reference image. One picture for every crafted object
// (players never see it). The default is src/craft/image/ref.webp (the game's, /1b); the
// lab can replace it (kept in this browser, scaled down to 768 px).
import DEFAULT_REF from '../craft/image/ref.webp';

const KEY = 'craftlab.ref';
const MAX = 768;

// any picture -> a JPEG data URL of at most 768 px (providers need the bytes, not a local path)
async function toDataUrl(src: string): Promise<string> {
  const im = new Image();
  im.src = src;
  await im.decode();
  const k = Math.min(1, MAX / Math.max(im.width, im.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(im.width * k);
  cv.height = Math.round(im.height * k);
  cv.getContext('2d')!.drawImage(im, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.88);
}

export const isCustomRef = () => {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
};

export async function currentRef(): Promise<string> {
  try {
    const own = localStorage.getItem(KEY);
    if (own) return own;
  } catch {
    /* fine */
  }
  return toDataUrl(DEFAULT_REF);
}

export async function replaceRef(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const d = await toDataUrl(url);
    try {
      localStorage.setItem(KEY, d);
    } catch {
      throw new Error('Das Bild ist zu groß für den Browser-Speicher.');
    }
    return d;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function resetRef() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* fine */
  }
}
