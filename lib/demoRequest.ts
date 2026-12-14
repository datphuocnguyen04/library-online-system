import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySession } from './session';
import { isDemoUser } from './demo';

/** True when the current request comes from a demo sign-in (route handlers only). */
export async function isDemoRequest(): Promise<boolean> {
  const cookieStore = await cookies();
  return isDemoUser(await verifySession(cookieStore.get(SESSION_COOKIE)?.value));
}
