import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { signSession, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db'; 
import bcrypt from 'bcryptjs';
import { openPasswordFields } from '@/lib/secureField';

// One message for "no such account" and "wrong password", so the login form
// can't be used to find out which emails have accounts.
const INVALID_LOGIN = 'Invalid email or password';

// When the email is unknown we still run one bcrypt check (against this
// dummy hash, same cost as real ones), so both cases take about as long.
let dummyHash: Promise<string> | null = null;
const getDummyHash = () => (dummyHash ??= bcrypt.hash('dummy-password-for-timing', 10));

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;
    // Password arrives RSA-encrypted (see lib/secureField.ts)
    const opened = openPasswordFields(body, ['password'] as const);
    if (!opened.ok) return NextResponse.json({ error: opened.error }, { status: 400 });
    const { password } = opened.values;

    // 1. Validate input
    if (!email || !password) {
      return NextResponse.json({ error: 'Please enter your email and password' }, { status: 400 });
    }

    // 2. Query DB
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      await bcrypt.compare(password, await getDummyHash());
      return NextResponse.json({ error: INVALID_LOGIN }, { status: 401 });
    }

    const user = result.rows[0];

    // 3. Check Password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: INVALID_LOGIN }, { status: 401 });
    }

    // 4. CHUẨN HÓA DỮ LIỆU (QUAN TRỌNG)
    // Thay vì dùng ...userWithoutPass, ta tạo object mới sạch sẽ hơn
    const safeUser = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role ? user.role.trim() : '', 
        // Map student_id (DB) -> studentId (Frontend)
        studentId: user.student_id || null 
    };

    // 5. Lưu Cookie
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, await signSession(safeUser), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    // 6. Trả về response
    return NextResponse.json({
      message: 'Logged in successfully',
      user: safeUser // Frontend sẽ nhận được role đã trim và studentId chuẩn
    });

  } catch (error) {
    console.error('Login Error:', error);
    return NextResponse.json({ error: 'System error' }, { status: 500 });
  }
}