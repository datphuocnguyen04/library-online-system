import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';
import bcrypt from 'bcryptjs';
import { openPasswordFields } from '@/lib/secureField';
import { maskEmail } from '@/lib/demo';
import { isDemoRequest } from '@/lib/demoRequest';

// Middleware check Admin
async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
  if (!sessionData) return null;
  const user = JSON.parse(sessionData);
  return user.role === 'admin';
}

// 1. LẤY DANH SÁCH USER
export async function GET(request: Request) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') || '';
    // Demo visitors see masked emails, and can't search by email either
    // (a match would confirm that an address has an account).
    const demo = await isDemoRequest();

    const sql = `
      SELECT id, name, email, role, student_id, avatar, created_at 
      FROM users 
      WHERE name ILIKE $1 OR ${demo ? '' : 'email ILIKE $1 OR '}student_id ILIKE $1
      ORDER BY created_at DESC
    `;
    const result = await pool.query(sql, [`%${query}%`]);

    // Map dữ liệu
    const users = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      email: demo ? maskEmail(row.email) : row.email,
      role: row.role,
      studentId: row.student_id,
      avatar: row.avatar
    }));

    return NextResponse.json(users);
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// 2. TẠO USER MỚI
export async function POST(request: Request) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await request.json();
    const { name, email, role, studentId } = body;
    // Password arrives RSA-encrypted (see lib/secureField.ts)
    const opened = openPasswordFields(body, ['password'] as const);
    if (!opened.ok) return NextResponse.json({ error: opened.error }, { status: 400 });
    const { password } = opened.values;

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Missing required information' }, { status: 400 });
    }

    // Kiểm tra email trùng
    const check = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (check.rows.length > 0) return NextResponse.json({ error: 'Email already exists!' }, { status: 400 });

    // Mã hóa mật khẩu
    const hashedPassword = await bcrypt.hash(password, 10);
    const avatar = `https://ui-avatars.com/api/?name=${name.replace(' ', '+')}&background=random`;

    await pool.query(`
      INSERT INTO users (name, email, password, role, student_id, avatar)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [name, email, hashedPassword, role || 'student', studentId || null, avatar]);

    return NextResponse.json({ message: 'Account created successfully!' });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}