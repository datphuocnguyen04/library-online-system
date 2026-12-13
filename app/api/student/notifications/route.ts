import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

// 1. GET: Lấy danh sách thông báo
export async function GET() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
  
  // Kiểm tra đăng nhập
  if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  
  const user = JSON.parse(sessionData);

  try {
    const res = await pool.query(
        `SELECT * FROM notifications 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT 20`,
        [user.id]
    );
    return NextResponse.json(res.rows);
  } catch (error) {
    return NextResponse.json({ error: 'Error' }, { status: 500 });
  }
}

// 2. PUT: Đánh dấu đã đọc
export async function PUT(request: Request) {
    // --- BỔ SUNG CHECK LOGIN ---
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);
    // ---------------------------

    try {
        const { id } = await request.json(); // ID thông báo
        
        // Cập nhật (Thêm điều kiện AND user_id = $2 để đảm bảo chỉ sửa đúng thông báo của mình)
        await pool.query(
            "UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2", 
            [id, user.id]
        );
        
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: 'Error' }, { status: 500 });
    }
}