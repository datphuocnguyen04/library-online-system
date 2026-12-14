// Load test: N users press "Log in" at the same moment.
//
//   node tests/load/login-load.mjs
//   npm run test:load
//
// Settings (environment variables):
//   LOAD_BASE_URL   site to test            (default: the preview environment)
//   LOAD_USERS      simultaneous logins     (default 100)
//   LOAD_EMAIL      account to log in as    (default student1@troylib.test)
//   LOAD_PASSWORD   its password. If not set, a deliberately wrong password is
//                   used: the server does the same work (DB lookup, RSA decrypt,
//                   bcrypt check) and answers 401 "Invalid email or password".
//   LOAD_P95_MS     fail if p95 is slower    (default 1000)
//   LOAD_MAX_MS     fail if the slowest is slower (default 2000)
//   LOAD_JUDGE      which burst must meet the limits:
//                   "warm" (default): a second burst, when the app copies are running
//                   "cold": the first burst, when AWS must start ~100 new copies
//
// Each virtual user does what the browser does: GET /api/auth/challenge,
// encrypts the password (RSA-OAEP), then POST /api/auth/login. Challenges are
// prepared first, then all login requests are released at the same instant.
// Two bursts are sent: the first (cold) makes AWS start new copies of the app,
// the second (warm) shows the speed once they are running. Both are reported.

const BASE = (process.env.LOAD_BASE_URL || 'https://preview-rwp5--library-online-system.amplify.app').replace(/\/$/, '');
const USERS = Number(process.env.LOAD_USERS || 100);
const EMAIL = process.env.LOAD_EMAIL || 'student1@troylib.test';
const REAL_PASSWORD = process.env.LOAD_PASSWORD;
const PASSWORD = REAL_PASSWORD || 'load-test-wrong-password';
const EXPECT = REAL_PASSWORD ? 200 : 401; // 401 + "Invalid email or password" when using the wrong password
const P95_LIMIT = Number(process.env.LOAD_P95_MS || 1000);
const MAX_LIMIT = Number(process.env.LOAD_MAX_MS || 2000);
const JUDGE = process.env.LOAD_JUDGE === 'cold' ? 'cold' : 'warm';

const enc = new TextEncoder();
const now = () => performance.now();

async function prepare() {
  const t0 = now();
  const res = await fetch(`${BASE}/api/auth/challenge`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`challenge HTTP ${res.status}`);
  const { publicKey, challenge } = await res.json();
  const challengeMs = now() - t0;
  const key = await crypto.subtle.importKey('spki', Buffer.from(publicKey, 'base64'), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const nonce = challenge.split('.')[1];
  const ct = await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, key, enc.encode(JSON.stringify({ n: nonce, p: PASSWORD })));
  return { challengeMs, body: JSON.stringify({ email: EMAIL, password: Buffer.from(ct).toString('base64'), challenge }) };
}

async function login(body) {
  const t0 = now();
  try {
    const res = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    const data = await res.json().catch(() => ({}));
    const ms = now() - t0;
    const ok = res.status === EXPECT && (EXPECT === 200 || data.error === 'Invalid email or password');
    return { ms, status: res.status, ok, error: ok ? null : `${res.status} ${data.error || ''}`.trim() };
  } catch (e) {
    return { ms: now() - t0, status: 0, ok: false, error: e.message };
  }
}

function pct(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}
function summary(label, values) {
  const s = [...values].sort((a, b) => a - b);
  const avg = s.reduce((a, b) => a + b, 0) / s.length;
  const f = (x) => `${Math.round(x)}`.padStart(5);
  console.log(`${label.padEnd(18)} min${f(s[0])}  avg${f(avg)}  p50${f(pct(s, 50))}  p90${f(pct(s, 90))}  p95${f(pct(s, 95))}  p99${f(pct(s, 99))}  max${f(s[s.length - 1])}  (ms)`);
  return { p95: pct(s, 95), max: s[s.length - 1] };
}

console.log(`Target: ${BASE}`);
console.log(`Users: ${USERS} simultaneous logins as ${EMAIL} (${REAL_PASSWORD ? 'real password, expect 200' : 'wrong password, expect 401 "Invalid email or password"'})`);
console.log(`Limits: p95 <= ${P95_LIMIT} ms, max <= ${MAX_LIMIT} ms, 0 errors (judged on the ${JUDGE} burst)\n`);

// 1. Warm-up so a cold start doesn't distort the burst
for (let i = 0; i < 5; i++) await login((await prepare()).body);

async function burst(name) {
  // Prepare all challenges + encrypted passwords, then release every login at the same instant
  const prepared = await Promise.all(Array.from({ length: USERS }, prepare));
  const tBurst = now();
  const results = await Promise.all(prepared.map((p) => login(p.body)));
  const wall = now() - tBurst;
  console.log(`--- ${name} burst`);
  summary('challenge (GET)', prepared.map((p) => p.challengeMs));
  const stats = summary('login (POST)', results.map((r) => r.ms));
  const errors = results.filter((r) => !r.ok);
  console.log(`All ${USERS} answered in ${Math.round(wall)} ms  ->  ${(USERS / (wall / 1000)).toFixed(1)} logins/second`);
  console.log(`Errors: ${errors.length}`);
  const byError = {};
  for (const e of errors) byError[e.error] = (byError[e.error] || 0) + 1;
  for (const [k, v] of Object.entries(byError)) console.log(`  ${v} x ${k}`);
  const pass = errors.length === 0 && stats.p95 <= P95_LIMIT && stats.max <= MAX_LIMIT;
  const why = (stats.p95 > P95_LIMIT ? `  (p95 ${Math.round(stats.p95)} ms > ${P95_LIMIT})` : '') +
    (stats.max > MAX_LIMIT ? `  (max ${Math.round(stats.max)} ms > ${MAX_LIMIT})` : '') +
    (errors.length ? `  (${errors.length} errors)` : '');
  console.log(`${name}: ${pass ? 'within limits' : 'over limits' + why}\n`);
  return { pass, why };
}

const cold = await burst('cold');
const warm = await burst('warm');
const judged = JUDGE === 'cold' ? cold : warm;
console.log(`RESULT: ${judged.pass ? 'PASS' : 'FAIL'} (${JUDGE} burst)${judged.why}`);
process.exit(judged.pass ? 0 : 1);
