import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    const { loanId, reason } = await request.json();

    if (!loanId || !reason) {
      return NextResponse.json({ error: 'Missing information' }, { status: 400 });
    }

    // 1. Check quyền sở hữu (User có đúng là người mượn cuốn này không?)
    const checkLoan = await pool.query(
        'SELECT id FROM loans WHERE id = $1 AND user_id = $2',
        [loanId, user.id]
    );
    if (checkLoan.rows.length === 0) {
        return NextResponse.json({ error: 'Invalid data' }, { status: 403 });
    }

    // 2. Check spam (Chưa xử lý cái cũ thì không gửi cái mới)
    const checkExist = await pool.query(
        "SELECT id FROM issue_reports WHERE loan_id = $1 AND status = 'PENDING'",
        [loanId]
    );
    if (checkExist.rows.length > 0) {
        return NextResponse.json({ error: 'A report is already pending, please wait.' }, { status: 400 });
    }

    // 3. Insert (Lưu cả user_id vào để tiện truy vấn sau này)
    await pool.query(
      `INSERT INTO issue_reports (user_id, loan_id, reason) VALUES ($1, $2, $3)`,
      [user.id, loanId, reason]
    );

    return NextResponse.json({ message: 'Report submitted successfully!' });

  } catch (error) {
    console.error('Report Error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}