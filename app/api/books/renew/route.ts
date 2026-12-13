import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function POST(request: Request) {
  try {
    // 1. Check Auth
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    const { loanId, newDueDate } = await request.json();

    if (!newDueDate) {
      return NextResponse.json({ error: 'New due date is required' }, { status: 400 });
    }

    // 2. Get Loan Details
    const loanQuery = `
      SELECT book_id, renewal_count FROM loans 
      WHERE id = $1 AND user_id = $2 AND status = 'BORROWED'
    `;
    const loanResult = await pool.query(loanQuery, [loanId, user.id]);

    if (loanResult.rows.length === 0) {
      return NextResponse.json({ error: 'Loan not found or active' }, { status: 400 });
    }

    const bookId = loanResult.rows[0].book_id;
    const renewalCount = loanResult.rows[0].renewal_count || 0;

    // Check Renewal Limit
    if (renewalCount >= 1) {
      return NextResponse.json({ error: 'Limit reached: Book can only be renewed once.' }, { status: 400 });
    }

    // 3. CHECK RESERVATIONS (CRITICAL LOGIC)
    // If ANYONE has reserved this book (status='RESERVED'), deny the renewal.
    // This forces the current user to return the book so the reservation queue can proceed.
    const reserveCheck = await pool.query(`
      SELECT id FROM reserves 
      WHERE book_id = $1 AND status = 'RESERVED'
      LIMIT 1
    `, [bookId]);

    if (reserveCheck.rows.length > 0) {
      return NextResponse.json({ 
        // This error message explains exactly why
        error: 'Renew Failed: This book has been reserved by another student. You must return it by the due date.' 
      }, { status: 400 });
    }

    // 4. Proceed with Renewal
    const renewQuery = `
      UPDATE loans 
      SET due_date = $1, renewal_count = renewal_count + 1
      WHERE id = $2 AND user_id = $3 AND status = 'BORROWED'
      RETURNING due_date
    `;
    
    const result = await pool.query(renewQuery, [newDueDate, loanId, user.id]);

    return NextResponse.json({ 
      message: 'Loan renewed successfully!',
      newDueDate: result.rows[0].due_date 
    });

  } catch (error) {
    console.error('Renew Error:', error);
    return NextResponse.json({ error: 'System Error' }, { status: 500 });
  }
}