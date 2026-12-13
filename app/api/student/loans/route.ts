import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    // Lấy chi tiết sách đang mượn
    const query = `
      SELECT 
        l.id, l.due_date, l.borrow_date, l.status,
        b.title, b.author, b.cover, b.category
      FROM loans l
      JOIN books b ON l.book_id = b.id
      WHERE l.user_id = $1 AND l.status = 'BORROWED'
      ORDER BY l.due_date ASC
    `;

    const result = await pool.query(query, [user.id]);

    // Map dữ liệu
    const loans = result.rows.map(row => ({
      id: row.id,
      borrowDate: row.borrow_date,
      dueDate: row.due_date,
      status: row.status,
      book: {
        title: row.title,
        author: row.author,
        cover: row.cover,
        category: row.category
      }
    }));

    return NextResponse.json(loans);

  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}