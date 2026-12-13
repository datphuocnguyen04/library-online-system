import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, signSession, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';
import bcrypt from 'bcryptjs';
import { openPasswordFields } from '@/lib/secureField';

// Middleware check Admin
async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
  if (!sessionData) return null;
  const user = JSON.parse(sessionData);
  return user.role === 'admin' ? user : null;
}

export async function PUT(request: Request) {
  const admin = await checkAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { type } = body; // 'info' hoặc 'password'

    if (type === 'info') {
      // Cập nhật thông tin chung
      const { name, avatar } = body;
      const res = await pool.query(
        'UPDATE users SET name = $1, avatar = $2 WHERE id = $3 RETURNING name, avatar, email, role, id',
        [name, avatar, admin.id]
      );
      
      // Update cookie
      const updatedUser = res.rows[0];
      const cookieStore = await cookies();
      cookieStore.set(SESSION_COOKIE, await signSession(updatedUser), {
        httpOnly: true, secure: process.env.NODE_ENV === 'production', path: '/'
      });

      return NextResponse.json({ message: 'Profile updated!', user: updatedUser });
    } 
    
    else if (type === 'password') {
      // Đổi mật khẩu
      // Passwords arrive RSA-encrypted (see lib/secureField.ts)
      const opened = openPasswordFields(body, ['currentPassword', 'newPassword'] as const);
      if (!opened.ok) return NextResponse.json({ error: opened.error }, { status: 400 });
      const { currentPassword, newPassword } = opened.values;
      if (!currentPassword || newPassword.length < 6) {
        return NextResponse.json({ error: 'New password must be at least 6 characters' }, { status: 400 });
      }
      
      // Lấy pass cũ trong DB
      const userRes = await pool.query('SELECT password FROM users WHERE id = $1', [admin.id]);
      const dbPass = userRes.rows[0].password;

      // Check pass cũ
      if (!await bcrypt.compare(currentPassword, dbPass)) {
        return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
      }

      // Hash pass mới
      const hashed = await bcrypt.hash(newPassword, 10);
      await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashed, admin.id]);

      return NextResponse.json({ message: 'Password changed successfully!' });
    }

  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}