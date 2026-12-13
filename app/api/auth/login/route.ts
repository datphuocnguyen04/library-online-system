import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import pool from '@/lib/db'; 
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // 1. Validate input
    if (!email || !password) {
      return NextResponse.json({ error: 'Please enter your email and password' }, { status: 400 });
    }

    // 2. Query DB
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: 'Account does not exist' }, { status: 401 });
    }

    const user = result.rows[0];

    // 3. Check Password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: 'Incorrect password' }, { status: 401 });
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
    console.log("==================================================");
    console.log("DEBUG Admin User Object being set to Cookie:", safeUser);
    console.log("==================================================");

    // 5. Lưu Cookie
    const cookieStore = await cookies();
    cookieStore.set('session_user', JSON.stringify(safeUser), {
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