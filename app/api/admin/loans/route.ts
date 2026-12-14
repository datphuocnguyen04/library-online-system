import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { maskEmails } from '@/lib/demo';
import { isDemoRequest } from '@/lib/demoRequest';

export const dynamic = 'force-dynamic'; // Chặn cache

export async function GET() {
  try {
    // Join 3 bảng: loans, users, books để lấy đầy đủ thông tin hiển thị
    const query = `
      SELECT 
        l.id, 
        l.borrow_date, 
        l.due_date, 
        l.status,
        u.name as student_name, 
        u.email,
        b.title as book_title, 
        b.cover
      FROM loans l
      JOIN users u ON l.user_id = u.id
      JOIN books b ON l.book_id = b.id
      ORDER BY l.due_date ASC
    `;
    
    const result = await pool.query(query);
    // Demo visitors see masked emails (lib/demo.ts).
    return NextResponse.json((await isDemoRequest()) ? maskEmails(result.rows) : result.rows);
  } catch (error) {
    console.error('Fetch Loans Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}