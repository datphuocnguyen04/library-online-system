import { NextResponse } from 'next/server';
import { createChallenge, publicKeyBase64 } from '@/lib/secureField';

// Public key + short-lived challenge used to encrypt passwords in the browser.
export async function GET() {
  return NextResponse.json(
    { publicKey: publicKeyBase64(), challenge: createChallenge() },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
