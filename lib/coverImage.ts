// Checks a book cover before it is saved (admin add/edit book).
//
// A cover is either
//   - an uploaded image, sent as a data URL: JPEG, PNG, WebP or GIF, at most
//     2 MB, and its first bytes must really be that kind of image (so a
//     program file renamed to .jpg is refused), or
//   - an https link to one of COVER_URL_HOSTS. next.config.ts reads the same
//     list: <Image> only loads pictures from hosts listed there.
// SVG is not accepted: an SVG file can carry scripts.
//
// No Next.js imports here: next.config.ts imports this file.

export const COVER_URL_HOSTS = ['images.unsplash.com', 'source.unsplash.com'];

export const MAX_COVER_BYTES = 2 * 1024 * 1024;

// First bytes of each accepted image type.
const SIGNATURES: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
  'image/gif': (b) => b.subarray(0, 4).toString('latin1') === 'GIF8',
};

const DATA_URL = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/;

export type CoverCheck = { ok: true; cover: string | null } | { ok: false; error: string };

/** Empty means "no cover" (null). Anything else must be a valid image or allowed link. */
export function checkCover(value: unknown): CoverCheck {
  if (value === undefined || value === null) return { ok: true, cover: null };
  if (typeof value !== 'string') return { ok: false, error: 'The cover must be an image or a link.' };
  const cover = value.trim();
  if (!cover) return { ok: true, cover: null };

  if (cover.startsWith('data:')) {
    const match = DATA_URL.exec(cover);
    if (!match) {
      return { ok: false, error: 'The cover must be a JPEG, PNG, WebP or GIF image.' };
    }
    const [, mimeType, base64] = match;
    // Size check before decoding: 4 base64 characters hold 3 bytes.
    if ((base64.length / 4) * 3 > MAX_COVER_BYTES + 3) {
      return { ok: false, error: 'The cover image is too large (max 2MB).' };
    }
    const bytes = Buffer.from(base64, 'base64');
    if (bytes.length > MAX_COVER_BYTES) {
      return { ok: false, error: 'The cover image is too large (max 2MB).' };
    }
    if (!SIGNATURES[mimeType](bytes)) {
      return { ok: false, error: 'This file is not a real image. Please choose a JPEG, PNG, WebP or GIF picture.' };
    }
    return { ok: true, cover };
  }

  let url: URL;
  try {
    url = new URL(cover);
  } catch {
    return { ok: false, error: 'The cover link is not a valid web address.' };
  }
  if (url.protocol !== 'https:' || !COVER_URL_HOSTS.includes(url.hostname)) {
    return {
      ok: false,
      error: `Cover links must start with https:// and come from ${COVER_URL_HOSTS.join(' or ')}. Or upload the image instead.`,
    };
  }
  return { ok: true, cover: url.toString() };
}
