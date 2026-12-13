import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, verifiedSessionJson } from '@/lib/session';

// Guards pages AND their APIs:
//   /admin, /api/admin     -> admins only
//   /student, /api/student -> any signed-in user (student or admin)
// Pages are redirected; API calls get a JSON 401/403.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const isApi = path.startsWith('/api/');
  const rawCookie = request.cookies.get(SESSION_COOKIE)?.value;

  // Only trust the cookie if its signature is valid (see lib/session.ts).
  const session = await verifiedSessionJson(rawCookie);
  let userRole = '';
  if (session) {
    const user = JSON.parse(session);
    userRole = String(user.role || '').trim().toLowerCase();
  }

  const isAdminArea = path.startsWith('/admin') || path.startsWith('/api/admin');
  const isStudentArea = path.startsWith('/student') || path.startsWith('/api/student');

  // Not signed in (or the cookie was edited / is an old unsigned one)
  if (!session) {
    if (isAdminArea || isStudentArea) {
      const response = isApi
        ? NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        : NextResponse.redirect(new URL('/login', request.url));
      if (rawCookie) response.cookies.delete(SESSION_COOKIE);
      return response;
    }
    return NextResponse.next();
  }

  if (isAdminArea && userRole !== 'admin') {
    return isApi
      ? NextResponse.json({ error: 'Forbidden: Admin access only' }, { status: 403 })
      : NextResponse.redirect(new URL('/student/dashboard', request.url));
  }

  if (isStudentArea && userRole !== 'student' && userRole !== 'admin') {
    return isApi
      ? NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      : NextResponse.redirect(new URL('/', request.url));
  }

  // Already signed in but opening /login
  if (path === '/login') {
    if (userRole === 'admin') return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    if (userRole === 'student') return NextResponse.redirect(new URL('/student/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/student/:path*', '/api/admin/:path*', '/api/student/:path*', '/login'],
};
