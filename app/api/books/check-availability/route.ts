// File: app/api/books/check-availability/route.ts
import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');

    if (!bookId) return NextResponse.json({ error: 'Book ID required' }, { status: 400 });

    // Tìm ngày trả sách sớm nhất (của cuốn đang được mượn)
    const query = `
      SELECT due_date 
      FROM loans 
      WHERE book_id = $1 AND status = 'BORROWED' 
      ORDER BY due_date ASC 
      LIMIT 1
    `;
    
    const result = await pool.query(query, [bookId]);

    if (result.rows.length > 0) {
      // Trả về ngày trả sách (YYYY-MM-DD)
      const dueDate = new Date(result.rows[0].due_date);
      return NextResponse.json({ nextAvailableDate: dueDate.toISOString().split('T')[0] });
    } else {
      // Nếu không ai mượn (nhưng available = 0 -> có thể do lỗi kho hoặc reserve), trả về ngày mai
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return NextResponse.json({ nextAvailableDate: tomorrow.toISOString().split('T')[0] });
    }

  } catch (error) {
    return NextResponse.json({ error: 'Server Error' }, { status: 500 });
  }
}