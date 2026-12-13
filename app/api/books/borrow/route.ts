import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function POST(request: Request) {
  try {
    // 1. Xác thực người dùng
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    // --- NHẬN DỮ LIỆU TỪ FRONTEND ---
    const { bookId, borrowDate, dueDate } = await request.json();

    const startDate = borrowDate ? new Date(borrowDate) : new Date();

    let finalDueDate: Date;
    if (dueDate) {
      finalDueDate = new Date(dueDate);
    } else {
      finalDueDate = new Date();
      finalDueDate.setDate(finalDueDate.getDate() + 14);
    }


    // Tính số ngày mượn
    const diffDays = Math.ceil(
      (finalDueDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    const client = await pool.connect();

    // Lấy max loan days từ settings
    const settings = await client.query(`
      SELECT max_loan_days FROM settings WHERE id = 1
    `);

    const maxLoanDays = settings.rows[0].max_loan_days;

    // Ít nhất 1 ngày
    if (diffDays < 1) {
      client.release();
      return NextResponse.json({
        error: "You must borrow a book for at least 1 day!"
      }, { status: 400 });
    }

    // Không vượt quá max loan
    if (diffDays > maxLoanDays) {
      client.release();
      return NextResponse.json({
        error: `You cannot borrow a book for more than ${maxLoanDays} days!`
      }, { status: 400 });
    }
    try {
      await client.query('BEGIN');

      // 2. CHECK BORROW LIMIT (Max 2 books at a time)
      const activeLoanCount = await client.query(`
        SELECT COUNT(*) as count 
        FROM loans 
        WHERE user_id = $1 AND status = 'BORROWED'
      `, [user.id]);

      const currentLoans = parseInt(activeLoanCount.rows[0].count);
      if (currentLoans >= 2) {
        await client.query('ROLLBACK');
        return NextResponse.json({
          error: `You are currently borrowing ${currentLoans} books. Please return a book before borrowing more (maximum 2 books).`,
        }, { status: 400 });
      }

      // 3. CHECK RESERVATION CONFLICT (QUAN TRỌNG: SỬA ĐOẠN NÀY)
      // Logic: Tìm xem có ai (khác user hiện tại) đã đặt sách trong khoảng thời gian này không?
      // Điều kiện trùng lặp: (StartA <= EndB) and (EndA >= StartB)
      const conflictCheck = await client.query(`
        SELECT start_date, end_date 
        FROM reserves 
        WHERE book_id = $1 
          AND status = 'RESERVED' 
          AND user_id != $2 -- Bỏ qua chính mình
          AND (start_date <= $4 AND end_date >= $3) -- Kiểm tra trùng lịch
        LIMIT 1
      `, [bookId, user.id, startDate, finalDueDate]);

      if (conflictCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        
        const conflict = conflictCheck.rows[0];
        
        // Format ngày tháng cho dễ đọc (DD/MM/YYYY)
        const sDate = new Date(conflict.start_date).toLocaleDateString('en-GB');
        const eDate = new Date(conflict.end_date).toLocaleDateString('en-GB');

        // Trả về đúng thông báo bạn yêu cầu
        return NextResponse.json({
          error: `This book is already reserved from ${sDate} to ${eDate}. Please choose different dates.`
        }, { status: 400 });
      }

      // 4. Kiểm tra và Trừ kho (Trừ available_copies)
      const updateBook = await client.query(`
        UPDATE books 
        SET available_copies = available_copies - 1 
        WHERE id = $1 AND available_copies > 0
        RETURNING id, title
      `, [bookId]);

      if (updateBook.rows.length === 0) {
        await client.query('ROLLBACK');
        return NextResponse.json({ error: 'This book is currently out of stock!' }, { status: 400 });
      }

      // 5. Tạo phiếu mượn (Insert Loan)
      // Lưu ý: Cột trong DB là 'borrow_date' hay 'start_date'? 
      // Dựa theo code cũ của bạn là 'start_date', nhưng chuẩn thường là 'borrow_date'. 
      // Tôi giữ nguyên 'start_date' theo code gốc của bạn.
      await client.query(`
        INSERT INTO loans (user_id, book_id, borrow_date, due_date, status)
        VALUES ($1, $2, $3, $4, 'BORROWED')
      `, [user.id, bookId, startDate, finalDueDate]);

      // 6. Xử lý Reservation của chính User (Nếu User này là người đã đặt trước)
      // Cập nhật trạng thái thành FULFILLED để không còn tính là đang đặt nữa
      await client.query(`
        UPDATE reserves 
        SET status = 'FULFILLED' 
        WHERE user_id = $1 AND book_id = $2 AND status = 'RESERVED'
      `, [user.id, bookId]);

      // (Tùy chọn) Có thể không cần cập nhật position nữa vì logic giờ dựa vào ngày tháng
      // Nhưng giữ lại để sạch data cũng tốt
      await client.query(`
        UPDATE reserves 
        SET position = position - 1 
        WHERE book_id = $1 AND status = 'RESERVED' AND position > 1
      `, [bookId]);

      await client.query('COMMIT');

      return NextResponse.json({
        message: `Mượn sách "${updateBook.rows[0].title}" thành công!`,
        success: true
      });

    } catch (e) {
      await client.query('ROLLBACK');
      console.error("Transaction Error:", e);
      return NextResponse.json({ error: 'Transaction processing error' }, { status: 500 });
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Borrow Error:', error);
    return NextResponse.json({ error: 'System error' }, { status: 500 });
  }
}