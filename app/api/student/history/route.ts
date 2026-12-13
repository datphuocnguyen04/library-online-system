import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function GET() {
  try {
    // 1. Xác thực
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    // 2. Query Database
    // Lấy tất cả record trong bảng loans của user này
    const query = `
      SELECT 
        l.id, l.borrow_date, l.due_date, l.return_date, l.status,
        b.title, b.author, b.cover, b.category
      FROM loans l
      JOIN books b ON l.book_id = b.id
      WHERE l.user_id = $1
      ORDER BY l.borrow_date DESC
    `;

    const result = await pool.query(query, [user.id]);

    // 3. Map dữ liệu
    const history = result.rows.map(row => ({
      id: row.id,
      borrowDate: row.borrow_date,
      dueDate: row.due_date,
      returnDate: row.return_date,
      status: row.status, // 'BORROWED', 'RETURNED', 'OVERDUE'
      book: {
        title: row.title,
        author: row.author,
        cover: row.cover,
        category: row.category
      }
    }));

    return NextResponse.json(history);

  } catch (error) {
    console.error('History API Error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}