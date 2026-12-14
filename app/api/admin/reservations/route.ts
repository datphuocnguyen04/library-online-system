import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { maskEmails } from '@/lib/demo';
import { isDemoRequest } from '@/lib/demoRequest';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const query = `
      SELECT 
        r.id, 
        r.position, 
        r.status, 
        r.reserved_at,
        u.name as student_name, 
        u.email,
        b.title as book_title, 
        b.cover
      FROM reserves r
      JOIN users u ON r.user_id = u.id
      JOIN books b ON r.book_id = b.id
      WHERE r.status = 'RESERVED'
      ORDER BY r.reserved_at ASC -- Người đặt sớm xếp trên
    `;
    
    const result = await pool.query(query);
    // Demo visitors see masked emails (lib/demo.ts).
    return NextResponse.json((await isDemoRequest()) ? maskEmails(result.rows) : result.rows);
  } catch (error) {
    console.error('Fetch Reservations Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}