import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

// 1. Middleware bảo mật (Chỉ Admin mới được gọi)
async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
  if (!sessionData) return null;
  const user = JSON.parse(sessionData);
  return user.role === 'admin';
}

// 2. Đổi thành POST để khớp với Frontend
export async function POST(request: Request) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { loanId } = await request.json();

    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');

        // A. Kiểm tra xem phiếu mượn có tồn tại và chưa trả không
        const loanQuery = await client.query("SELECT book_id, status FROM loans WHERE id = $1", [loanId]);
        
        if (loanQuery.rows.length === 0) {
            await client.query('ROLLBACK');
            return NextResponse.json({ error: 'Loan record does not exist' }, { status: 404 });
        }

        if (loanQuery.rows[0].status === 'RETURNED') {
            await client.query('ROLLBACK');
            return NextResponse.json({ error: 'This book has already been returned!' }, { status: 400 });
        }

        const bookId = loanQuery.rows[0].book_id;

        // B. Cập nhật Loans: Đánh dấu đã trả
        await client.query(
            "UPDATE loans SET status = 'RETURNED', return_date = NOW() WHERE id = $1", 
            [loanId]
        );

        // C. Cập nhật Books: Cộng lại 1 cuốn vào kho
        await client.query(
            "UPDATE books SET available_copies = available_copies + 1 WHERE id = $1", 
            [bookId]
        );

        await client.query('COMMIT');
        
        return NextResponse.json({ message: 'Book returned successfully! Stock has been updated.' });

    } catch (e) {
        await client.query('ROLLBACK');
        console.error("Transaction Error:", e);
        throw e;
    } finally {
        client.release();
    }

  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}