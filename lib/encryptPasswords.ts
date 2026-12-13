// Browser side: encrypts password fields before they are sent, so the
// request payload shows only ciphertext. See lib/secureField.ts.
//
// Usage:
//   const { challenge, fields } = await encryptPasswords({ password });
//   fetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, ...fields, challenge }) });

const MAX_PASSWORD_BYTES = 128; // RSA-2048 OAEP-SHA256 fits 190 bytes incl. the nonce

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toBase64(bytes: ArrayBuffer): string {
  let bin = '';
  for (const b of new Uint8Array(bytes)) bin += String.fromCharCode(b);
  return btoa(bin);
}

export async function encryptPasswords<T extends Record<string, string>>(
  values: T,
): Promise<{ challenge: string; fields: Record<keyof T, string> }> {
  const res = await fetch('/api/auth/challenge', { cache: 'no-store' });
  if (!res.ok) throw new Error('Could not prepare a secure request. Please try again.');
  const { publicKey, challenge } = (await res.json()) as { publicKey: string; challenge: string };
  const nonce = challenge.split('.')[1];

  const key = await crypto.subtle.importKey(
    'spki',
    fromBase64(publicKey) as BufferSource,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt'],
  );

  const encoder = new TextEncoder();
  const fields = {} as Record<keyof T, string>;
  for (const [name, value] of Object.entries(values) as [keyof T, string][]) {
    if (!value) {
      fields[name] = ''; // empty means "not provided"
      continue;
    }
    if (encoder.encode(value).length > MAX_PASSWORD_BYTES) {
      throw new Error(`Password must be at most ${MAX_PASSWORD_BYTES} characters.`);
    }
    const data = encoder.encode(JSON.stringify({ n: nonce, p: value }));
    fields[name] = toBase64(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, data as BufferSource));
  }
  return { challenge, fields };
}
