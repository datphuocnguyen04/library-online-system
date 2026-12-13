import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';
import { openPasswordFields } from '@/lib/secureField';
import bcrypt from 'bcryptjs';

async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
  if (!sessionData) return null;
  return JSON.parse(sessionData).role === 'admin';
}

// 3. CẬP NHẬT USER (PUT)
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    // --- SỬA LỖI Ở ĐÂY ---
    const { id } = await params; // Phải await params trước khi dùng
    // ---------------------

    const body = await request.json();
    const { name, email, role, studentId } = body;
    // Password arrives RSA-encrypted; empty means "keep the current password"
    const opened = openPasswordFields(body, ['password'] as const);
    if (!opened.ok) return NextResponse.json({ error: opened.error }, { status: 400 });
    const { password } = opened.values;

    let sql, values;

    if (password && password.trim() !== "") {
      const hashedPassword = await bcrypt.hash(password, 10);
      sql = `UPDATE users SET name=$1, email=$2, role=$3, student_id=$4, password=$5 WHERE id=$6`;
      values = [name, email, role, studentId, hashedPassword, id];
    } else {
      sql = `UPDATE users SET name=$1, email=$2, role=$3, student_id=$4 WHERE id=$5`;
      values = [name, email, role, studentId, id];
    }

    await pool.query(sql, values);
    return NextResponse.json({ message: 'User updated successfully!' });

  } catch (error) {
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

// 4. XÓA USER (DELETE)
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    // --- SỬA LỖI Ở ĐÂY ---
    const { id } = await params; // Phải await params trước khi dùng
    // ---------------------

    // Không cho xóa chính mình
    const cookieStore = await cookies();
    const currentUser = JSON.parse(await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value) || '{}');
    
    if (currentUser.id === id) {
        return NextResponse.json({ error: 'You cannot delete your own account!' }, { status: 400 });
    }

    // Xóa dữ liệu liên quan trước (Foreign Key constraints)
    // 1. Xóa các báo cáo sự cố liên quan đến user này
    await pool.query('DELETE FROM issue_reports WHERE user_id = $1', [id]);
    
    // 2. Xóa các thông báo liên quan
    await pool.query('DELETE FROM notifications WHERE user_id = $1', [id]);

    // 3. Xóa lịch sử mượn sách (Loans)
    await pool.query('DELETE FROM loans WHERE user_id = $1', [id]);

    // 4. Cuối cùng mới xóa User
    await pool.query('DELETE FROM users WHERE id = $1', [id]);

    return NextResponse.json({ message: 'User account and related data deleted.' });
  } catch (error) {
    console.error("Delete User Error:", error);
    return NextResponse.json({ error: 'Failed to delete user (check server logs)' }, { status: 500 });
  }
}