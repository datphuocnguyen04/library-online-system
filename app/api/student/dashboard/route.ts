import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export const dynamic = 'force-dynamic'; // Chặn cache để dữ liệu luôn mới

export async function GET() {
  try {
    // 1. Xác thực người dùng
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    
    if (!sessionData) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sessionUser = JSON.parse(sessionData);

    const fullUserQuery = await pool.query(
        "SELECT id, name, email, role, student_id, avatar FROM users WHERE id = $1",
        [sessionUser.id]
    );

    if (fullUserQuery.rows.length === 0) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const fullUser = fullUserQuery.rows[0];

    const loansQuery = await pool.query(`
      SELECT l.id, l.due_date, l.status, b.title, b.author, b.cover, b.category, b.description
      FROM loans l
      JOIN books b ON l.book_id = b.id
      WHERE l.user_id = $1 AND l.status = 'BORROWED'
      ORDER BY l.due_date ASC
    `, [sessionUser.id]);

    // 4. Query: Tổng số sách đã đọc
    const totalReadingsQuery = await pool.query(
      "SELECT COUNT(*) FROM loans WHERE user_id = $1", 
      [sessionUser.id]
    );
    const totalReadings = parseInt(totalReadingsQuery.rows[0].count);

    const newBooksQuery = await pool.query(`
      SELECT id, title, author, category, cover, available_copies, description 
      FROM books 
      ORDER BY created_at DESC 
      LIMIT 4
    `);

    const favCatQuery = await pool.query(`
      SELECT b.category, COUNT(*) as count
      FROM loans l
      JOIN books b ON l.book_id = b.id
      WHERE l.user_id = $1
      GROUP BY b.category
      ORDER BY count DESC
      LIMIT 1
    `, [sessionUser.id]);

    let recBooksQuery;
    let recommendReason = "Recommended For You"; // Tiêu đề mặc định

    if (favCatQuery.rows.length > 0) {
        // TRƯỜNG HỢP 1: Có lịch sử mượn -> Lấy sách cùng thể loại
        const favCategory = favCatQuery.rows[0].category;
        
        // Lấy sách cùng category, còn hàng, random 4 cuốn (để không bị lặp lại giống nhau mỗi lần F5)
        recBooksQuery = await pool.query(`
            SELECT id, title, author, category, cover, available_copies, description 
            FROM books 
            WHERE category = $1 AND available_copies > 0 
            ORDER BY RANDOM() 
            LIMIT 4
        `, [favCategory]);
        
        // Nếu Category đó chỉ có ít sách (ví dụ 1 cuốn), có thể query trả về ít hơn 4.
        // Nếu muốn kỹ hơn, bạn có thể check length, nếu < 4 thì fill thêm sách random.
        // Nhưng tạm thời logic này là đủ tốt.
    } else {
        // TRƯỜNG HỢP 2: User mới (chưa mượn gì) -> Lấy Random như cũ
        recBooksQuery = await pool.query(`
            SELECT id, title, author, category, cover, available_copies, description 
            FROM books 
            WHERE available_copies > 0 
            ORDER BY RANDOM() 
            LIMIT 4
        `);
    }

    if (favCatQuery.rows.length > 0) {
        // TRƯỜNG HỢP A: User có lịch sử mượn -> Lấy sách cùng Category yêu thích
        const favCategory = favCatQuery.rows[0].category;
        recommendReason = `Because you like ${favCategory}`; // Đổi tiêu đề
        
        // Lấy sách thuộc category đó (ưu tiên còn hàng, random để đổi mới mỗi lần F5)
        recBooksQuery = await pool.query(`
            SELECT id, title, author, category, cover, available_copies, description 
            FROM books 
            WHERE category = $1 
            AND available_copies > 0 
            ORDER BY RANDOM() 
            LIMIT 4
        `, [favCategory]);
    } else {
        // TRƯỜNG HỢP B: User mới tinh -> Lấy sách Random
        recommendReason = "Popular Choices";
        recBooksQuery = await pool.query(`
            SELECT id, title, author, category, cover, available_copies, description 
            FROM books 
            WHERE available_copies > 0 
            ORDER BY RANDOM() 
            LIMIT 4
        `);
    }
    // -------------------------------------------------------------

    // 7. Chuẩn hóa dữ liệu (Mapping snake_case -> camelCase)
    const activeLoans = loansQuery.rows.map(row => ({
      id: row.id,
      dueDate: row.due_date,
      status: row.status,
      book: {
        title: row.title,
        author: row.author,
        cover: row.cover,
        category: row.category,
        description: row.description 
      }
    }));

    const newArrivals = newBooksQuery.rows.map(row => ({
      id: row.id,
      title: row.title,
      author: row.author,
      category: row.category,
      cover: row.cover,
      availableCopies: row.available_copies,
      description: row.description
    }));

    const recommended = recBooksQuery.rows.map(row => ({
      id: row.id,
      title: row.title,
      author: row.author,
      category: row.category,
      cover: row.cover,
      availableCopies: row.available_copies,
      description: row.description
    }));

    // 8. Trả về JSON
    return NextResponse.json({
      user: {
        name: fullUser.name,
        email: fullUser.email,
        avatar: fullUser.avatar, 
      }, 
      stats: {
        borrowedCount: activeLoans.length,
        dueSoonCount: activeLoans.filter(l => new Date(l.dueDate) < new Date(Date.now() + 3 * 86400000)).length,
        totalReadings: totalReadings 
      },
      activeLoans,
      newArrivals,
      recommended,
      recommendReason // ⚠️ Trả về dòng text lý do recommend
    });

  } catch (error) {
    console.error('Dashboard API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}