// Signed session cookie.
//
// The `session_user` cookie used to be plain JSON, so anyone could edit it in
// the browser (for example set "role":"admin"). Now its value is
//   base64url(json) + "." + base64url(HMAC-SHA256(json, SESSION_SECRET))
// and the server only trusts it when the signature matches.
//
// Uses Web Crypto, so it works both in API routes (Node.js) and in middleware.

export const SESSION_COOKIE = 'session_user';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set to a random string of at least 32 characters');
  }
  return secret;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(getSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

/** Turns a user object into a signed cookie value. */
export async function signSession(user: unknown): Promise<string> {
  const payload = encoder.encode(JSON.stringify(user));
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await getKey(), payload));
  return `${toBase64Url(payload)}.${toBase64Url(signature)}`;
}

/**
 * Checks a cookie value. Returns the JSON text of the user when the signature
 * is valid, otherwise undefined (missing, edited, or old unsigned cookie).
 */
export async function verifiedSessionJson(value: string | undefined): Promise<string | undefined> {
  if (!value) return undefined;
  const parts = value.split('.');
  if (parts.length !== 2) return undefined;
  try {
    const payload = fromBase64Url(parts[0]);
    const signature = fromBase64Url(parts[1]);
    const valid = await crypto.subtle.verify(
      'HMAC',
      await getKey(),
      signature as BufferSource,
      payload as BufferSource,
    );
    if (!valid) return undefined;
    const json = decoder.decode(payload);
    JSON.parse(json); // make sure it is valid JSON
    return json;
  } catch {
    return undefined;
  }
}

/** Same as verifiedSessionJson, but parsed. */
export async function verifySession<T = Record<string, unknown>>(value: string | undefined): Promise<T | null> {
  const json = await verifiedSessionJson(value);
  return json ? (JSON.parse(json) as T) : null;
}
