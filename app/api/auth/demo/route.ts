import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import pool from '@/lib/db';
import { signSession, verifySession, SESSION_COOKIE } from '@/lib/session';
import { DEMO_ACCOUNTS, DEMO_SESSION_SECONDS, isDemoModeOn, isDemoUser, type DemoRole } from '@/lib/demo';
import { resetDemoActivity, addSampleHistory } from '@/lib/demoReset';

// GET  /api/auth/demo -> { enabled, isDemo }  (login page buttons, demo banner)
// POST /api/auth/demo { role: "student" | "admin" } -> signs in as that demo account
//
// See lib/demo.ts for what demo visitors can and can't do.

export async function GET() {
  const cookieStore = await cookies();
  const user = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  const enabled = isDemoModeOn();
  return NextResponse.json({ enabled, isDemo: enabled && isDemoUser(user) });
}

export async function POST(request: Request) {
  if (!isDemoModeOn()) {
    return NextResponse.json({ error: 'The demo is not available.' }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const role = body?.role as DemoRole;
  if (role !== 'student' && role !== 'admin') {
    return NextResponse.json({ error: 'Choose "student" or "admin".' }, { status: 400 });
  }
  const account = DEMO_ACCOUNTS[role];

  const client = await pool.connect();
  let user: { id: string; name: string; email: string; role: string; student_id: string | null };
  try {
    await client.query('BEGIN');
    // One demo start at a time, so two visitors can't reset at the same moment.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('library-demo-reset'))");

    // Create the account the first time. Its password is random and never
    // stored anywhere, so the normal login form can't be used with it.
    const unusablePassword = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    const result = await client.query(
      `INSERT INTO users (email, password, name, role, student_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role
       RETURNING id, name, email, role, student_id`,
      [account.email, unusablePassword, account.name, role, account.studentId],
    );
    user = result.rows[0];

    await resetDemoActivity(client, user.id);
    await addSampleHistory(client, user.id);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Demo Login Error:', error);
    return NextResponse.json({ error: 'Could not start the demo. Please try again.' }, { status: 500 });
  } finally {
    client.release();
  }

  const safeUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.trim(),
    studentId: user.student_id || null,
    demo: true,
  };

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, await signSession(safeUser), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: DEMO_SESSION_SECONDS,
    path: '/',
  });

  return NextResponse.json({ message: 'Demo started', user: safeUser });
}
