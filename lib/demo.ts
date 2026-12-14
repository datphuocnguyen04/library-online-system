// Public demo ("Try the demo" on the login page), for visitors such as
// recruiters who have no account.
//
// Turned on only when the server has DEMO_MODE=true. Demo sign-ins carry
// `demo: true` in the signed session cookie, and proxy.ts uses that to keep
// demo visitors away from anything that would change real data:
//   - demo admin:   can look at every admin screen, but can't change anything
//   - demo student: can borrow, renew, reserve and report as usual; can't
//                   change the profile or password. Their activity is wiped
//                   each time someone starts the student demo.
// Emails of real accounts are masked in admin screens for demo visitors.
//
// No Next.js server imports here: proxy.ts uses this file too.

export const DEMO_BLOCKED_MESSAGE = 'This action is turned off in the demo.';

// Demo sessions are kept short; a visit doesn't need a week-long cookie.
export const DEMO_SESSION_SECONDS = 60 * 60 * 2;

// example.com is reserved for examples (RFC 2606): mail to it goes nowhere.
export const DEMO_ACCOUNTS = {
  student: { email: 'demo.student@example.com', name: 'Demo Student', studentId: 'DEMO-0001' },
  admin: { email: 'demo.admin@example.com', name: 'Demo Admin', studentId: null },
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;

export function isDemoModeOn(): boolean {
  return process.env.DEMO_MODE === 'true';
}

export function isDemoUser(user: unknown): boolean {
  return !!user && typeof user === 'object' && (user as { demo?: unknown }).demo === true;
}

const DEMO_EMAILS = new Set<string>(Object.values(DEMO_ACCOUNTS).map((a) => a.email));

/** "alice.nguyen@gmail.com" -> "a***@gmail.com" (demo accounts are left as they are). */
export function maskEmail(email: unknown): unknown {
  if (typeof email !== 'string' || DEMO_EMAILS.has(email)) return email;
  const at = email.lastIndexOf('@');
  if (at < 1) return '***';
  return `${email[0]}***${email.slice(at)}`;
}

/** Masks the `email` field of each row. */
export function maskEmails<T extends { email?: unknown }>(rows: T[]): T[] {
  return rows.map((row) => ({ ...row, email: maskEmail(row.email) }));
}

/**
 * Should proxy.ts refuse this request from a demo session?
 * Reads (GET/HEAD/OPTIONS) are always fine.
 */
export function isBlockedForDemo(method: string, path: string): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase())) return false;
  return (
    path.startsWith('/api/admin/') ||        // demo admin is look-only
    path.startsWith('/api/student/profile/') // no profile or password changes
  );
}
