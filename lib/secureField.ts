// Server side of "passwords never appear in readable form in the request".
//
// 1. GET /api/auth/challenge gives the browser our RSA public key and a
//    short-lived signed challenge "<expiresAt>.<nonce>.<signature>".
// 2. The browser encrypts {"n": nonce, "p": password} with RSA-OAEP-SHA256
//    (lib/encryptPasswords.ts) and sends the ciphertext plus the challenge.
// 3. openPasswordFields() checks the challenge, decrypts each field and checks
//    the nonce inside matches, so a ciphertext can't be reused with another
//    challenge or after the challenge expires.
//
// Note: HTTPS already protects passwords on the network. This layer keeps them
// out of the browser's developer tools, logs and screenshots.
import crypto from 'crypto';

const CHALLENGE_TTL_MS = 60_000;

let cachedKey: crypto.KeyObject | null = null;

function privateKey(): crypto.KeyObject {
  if (cachedKey) return cachedKey;
  const b64 = process.env.LOGIN_PRIVATE_KEY;
  if (!b64) throw new Error('LOGIN_PRIVATE_KEY is not set (base64 of a PKCS#8 DER RSA-2048 key)');
  cachedKey = crypto.createPrivateKey({ key: Buffer.from(b64, 'base64'), format: 'der', type: 'pkcs8' });
  return cachedKey;
}

/** Public key (SPKI DER, base64) for the browser. */
export function publicKeyBase64(): string {
  return crypto.createPublicKey(privateKey()).export({ type: 'spki', format: 'der' }).toString('base64');
}

function sign(data: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error('SESSION_SECRET is not set');
  return crypto.createHmac('sha256', `challenge:${secret}`).update(data).digest('base64url');
}

/** New challenge, valid for 60 seconds. */
export function createChallenge(): string {
  const data = `${Date.now() + CHALLENGE_TTL_MS}.${crypto.randomBytes(16).toString('base64url')}`;
  return `${data}.${sign(data)}`;
}

/** Returns the nonce if the challenge is genuine and not expired, else null. */
function verifyChallenge(challenge: unknown): string | null {
  if (typeof challenge !== 'string') return null;
  const parts = challenge.split('.');
  if (parts.length !== 3) return null;
  const [exp, nonce, sig] = parts;
  const expected = Buffer.from(sign(`${exp}.${nonce}`));
  const given = Buffer.from(sig);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  if (!(Number(exp) > Date.now())) return null;
  return nonce;
}

type OpenResult<K extends string> =
  | { ok: true; values: Record<K, string> }
  | { ok: false; error: string };

/**
 * Decrypts the named password fields of a request body.
 * An empty field stays '' (e.g. "leave password unchanged").
 * Plain-text passwords are refused.
 */
export function openPasswordFields<K extends string>(body: Record<string, unknown>, fields: readonly K[]): OpenResult<K> {
  const expired = { ok: false as const, error: 'Your session on this page expired. Please try again.' };
  const nonce = verifyChallenge(body?.challenge);
  if (!nonce) return expired;

  const values = {} as Record<K, string>;
  for (const field of fields) {
    const raw = body[field];
    if (raw === undefined || raw === null || raw === '') {
      values[field] = '';
      continue;
    }
    if (typeof raw !== 'string') return expired;
    try {
      const plain = crypto.privateDecrypt(
        { key: privateKey(), padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
        Buffer.from(raw, 'base64'),
      );
      const parsed = JSON.parse(plain.toString('utf8'));
      if (parsed?.n !== nonce || typeof parsed?.p !== 'string') return expired;
      values[field] = parsed.p;
    } catch {
      return expired;
    }
  }
  return { ok: true, values };
}
