import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, signSession, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function PUT(request: Request) {
  try {
    // ✅ PHẢI await
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);

    if (!sessionData) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessionUser = JSON.parse(sessionData);

    if (sessionUser.role !== 'student') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { name, avatar } = await request.json();

    const result = await pool.query(
      `
      UPDATE users
      SET name = $1,
          avatar = $2,
          updated_at = NOW()
      WHERE id = $3
      RETURNING id, name, email, avatar, role, student_id
      `,
      [name, avatar, sessionUser.id]
    );

    const row = result.rows[0];

    const updatedUser = {
      id: row.id,
      name: row.name,
      email: row.email,
      avatar: row.avatar,
      role: row.role,
      studentId: row.student_id,
    };

    const newSessionUser = { ...sessionUser, ...updatedUser };

    cookieStore.set(
      SESSION_COOKIE,
      await signSession(newSessionUser),
      {
        httpOnly: true,
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      }
    );

    return NextResponse.json({
      message: 'Updated successfully',
      user: updatedUser,
    });

  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
