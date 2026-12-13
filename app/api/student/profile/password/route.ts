import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    const { currentPassword, newPassword } = await request.json();

    // 1. Lấy mật khẩu hiện tại trong DB
    const userRes = await pool.query('SELECT password FROM users WHERE id = $1', [user.id]);
    if (userRes.rows.length === 0) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const dbPassword = userRes.rows[0].password;

    // 2. So sánh mật khẩu cũ
    const isMatch = await bcrypt.compare(currentPassword, dbPassword);
    if (!isMatch) {
      return NextResponse.json({ error: 'Current password is incorrect!' }, { status: 400 });
    }

    // 3. Mã hóa mật khẩu mới
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // 4. Lưu vào DB
    await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, user.id]);

    return NextResponse.json({ message: 'Password changed successfully!' });

  } catch (error) {
    console.error('Password Update Error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}