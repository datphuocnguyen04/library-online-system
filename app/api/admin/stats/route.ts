import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function GET() {
  try {
    // 1. Xác thực Admin (Quan trọng!)
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = JSON.parse(sessionData);
    if (user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access only' }, { status: 403 });
    }

    // 2. Thực hiện các Query thống kê song song (Promise.all cho nhanh)
    const [totalBooks, totalUsers, activeLoans, recentActivity] = await Promise.all([
      // Đếm tổng số đầu sách
      pool.query('SELECT COUNT(*) FROM books'),
      
      // Đếm tổng số sinh viên
      pool.query("SELECT COUNT(*) FROM users WHERE role = 'student'"),
      
      // Đếm số sách đang được mượn
      pool.query("SELECT COUNT(*) FROM loans WHERE status = 'BORROWED'"),
      
      // Lấy 5 hoạt động mượn sách gần nhất (Join bảng để lấy tên)
      pool.query(`
        SELECT l.id, l.borrow_date, u.name as user_name, b.title as book_title, l.status
        FROM loans l
        JOIN users u ON l.user_id = u.id
        JOIN books b ON l.book_id = b.id
        ORDER BY l.borrow_date DESC
        LIMIT 5
      `)
    ]);

    return NextResponse.json({
      totalBooks: parseInt(totalBooks.rows[0].count),
      totalUsers: parseInt(totalUsers.rows[0].count),
      activeLoans: parseInt(activeLoans.rows[0].count),
      recentActivity: recentActivity.rows.map(row => ({
        id: row.id,
        user: row.user_name,
        book: row.book_title,
        date: row.borrow_date,
        status: row.status
      }))
    });

  } catch (error) {
    console.error('Admin Stats Error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}