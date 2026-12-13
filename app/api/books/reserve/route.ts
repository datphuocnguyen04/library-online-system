import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

export async function POST(request: Request) {
  try {
    // 1. Check authentication
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    // Get Dates from request
    const { bookId, startDate, endDate } = await request.json();

    if (!bookId) return NextResponse.json({ error: 'Book ID is required' }, { status: 400 });
    
    // Basic Date Validation
    if (startDate && endDate) {
        if (new Date(startDate) > new Date(endDate)) {
            return NextResponse.json({ error: 'Start date cannot be after end date' }, { status: 400 });
        }
    }

    // 2. Check Book Info
    const bookCheck = await pool.query(`
      SELECT id, title, available_copies 
      FROM books WHERE id = $1
    `, [bookId]);

    if (bookCheck.rows.length === 0) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    const book = bookCheck.rows[0];

    // --- LOGIC: Check Date Conflict if Book is Out of Stock ---
    if (book.available_copies === 0) {
        // Find the earliest due date of active loans for this book
        const loanCheck = await pool.query(`
            SELECT due_date 
            FROM loans 
            WHERE book_id = $1 AND status = 'BORROWED' 
            ORDER BY due_date ASC 
            LIMIT 1
        `, [bookId]);

        if (loanCheck.rows.length > 0) {
            const currentDueDate = new Date(loanCheck.rows[0].due_date);
            const requestedStart = new Date(startDate);

            // Compare dates (Normalize to YYYY-MM-DD to avoid time issues)
            currentDueDate.setHours(0,0,0,0);
            requestedStart.setHours(0,0,0,0);

            // Constraint: Must reserve AFTER the due date
            if (requestedStart <= currentDueDate) {
                const nextValidDate = new Date(currentDueDate);
                nextValidDate.setDate(nextValidDate.getDate() + 1); // +1 Day
                
                return NextResponse.json({
                    error: `Book is borrowed until ${currentDueDate.toLocaleDateString()}. Please reserve starting from ${nextValidDate.toLocaleDateString()}.`
                }, { status: 400 });
            }
        }
    } else {
        // Optional: If book IS available, usually we borrow directly. 
        // But if you allow reserving available books, you might want to block it here 
        // or just let them reserve specific future dates.
        // For now, keeping your original logic:
        return NextResponse.json({
             error: 'Book is currently available. Please use "Borrow" instead.'
        }, { status: 400 });
    }

    // 3. Standard Checks (Existing Reservation, Limits)
    const existingReserve = await pool.query(`
      SELECT id FROM reserves 
      WHERE user_id = $1 AND book_id = $2 AND status = 'RESERVED'
    `, [user.id, bookId]);

    if (existingReserve.rows.length > 0) {
      return NextResponse.json({ error: 'You already have an active reservation for this book' }, { status: 400 });
    }

    // Reserve Limit Check
    const activeReservesRes = await pool.query(`
      SELECT COUNT(*) as count FROM reserves WHERE user_id = $1 AND status = 'RESERVED'
    `, [user.id]);
    if (parseInt(activeReservesRes.rows[0].count || '0') >= 2) {
      return NextResponse.json({ error: 'Reserve limit reached (Max 2).' }, { status: 400 });
    }

    // Borrow Limit Check
    const borrowCountRes = await pool.query(`
      SELECT COUNT(*) as count FROM loans WHERE user_id = $1 AND status = 'BORROWED'
    `, [user.id]);
    if (parseInt(borrowCountRes.rows[0].count || '0') >= 2) {
      return NextResponse.json({ error: 'Borrow limit reached (Max 2). Return a book first.' }, { status: 400 });
    }

    // 4. Get Queue Position
    const positionResult = await pool.query(`
      SELECT COALESCE(MAX(position), 0) + 1 as next_position 
      FROM reserves WHERE book_id = $1 AND status = 'RESERVED'
    `, [bookId]);
    const queuePosition = positionResult.rows[0].next_position;

    // 5. Create Reservation (Saving Start/End Dates)
    // ⚠️ Ensure your 'reserves' table has 'start_date' and 'end_date' columns
    const reserveResult = await pool.query(`
      INSERT INTO reserves (user_id, book_id, position, status, start_date, end_date)
      VALUES ($1, $2, $3, 'RESERVED', $4, $5)
      RETURNING id, position, reserved_at
    `, [user.id, bookId, queuePosition, startDate, endDate]);

    const reserve = reserveResult.rows[0];

    return NextResponse.json({
      message: `Book reserved successfully for ${startDate}!`,
      data: {
        reserveId: reserve.id,
        position: reserve.position,
        reservedAt: reserve.reserved_at,
        bookTitle: book.title
      }
    });

  } catch (error) {
    console.error('Reserve Error:', error);
    return NextResponse.json({ error: 'System Error' }, { status: 500 });
  }
}

// GET method remains the same (fetching history/status)
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
    if (!sessionData) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = JSON.parse(sessionData);

    const { searchParams } = new URL(request.url);
    const bookId = searchParams.get('bookId');

    // CASE 1: Lấy danh sách lịch sử đặt sách (Dùng cho HistoryTab)
    if (!bookId) {
      const allReservations = await pool.query(`
        SELECT 
            r.id, r.book_id, r.position, r.status, r.reserved_at, r.priority_expires_at,
            r.start_date, r.end_date, -- ✅ Lấy thêm ngày đặt
            b.title as book_title,
            b.author as book_author,  -- ✅ Lấy thêm tác giả
            b.cover as book_cover     -- ✅ Lấy thêm ảnh bìa
        FROM reserves r
        JOIN books b ON r.book_id = b.id
        WHERE r.user_id = $1
        ORDER BY r.reserved_at DESC
      `, [user.id]);

      return NextResponse.json(allReservations.rows.map(row => ({
        id: row.id,
        bookId: row.book_id,
        position: row.position,
        status: row.status,
        reservedAt: row.reserved_at,
        priorityExpiresAt: row.priority_expires_at,
        // Map dữ liệu phẳng từ SQL
        bookTitle: row.book_title,
        bookAuthor: row.book_author,
        bookCover: row.book_cover,
        startDate: row.start_date,
        endDate: row.end_date,
        hasPriority: row.priority_expires_at && new Date(row.priority_expires_at) > new Date()
      })));
    }

    // CASE 2: Kiểm tra trạng thái đặt của 1 cuốn sách (Dùng cho CatalogTab)
    // ... (Giữ nguyên phần logic có bookId nếu bạn không muốn sửa gì ở đó)
    // Tuy nhiên, để chắc chắn không lỗi, tôi viết lại đoạn này luôn:
    const query = `
      SELECT 
        r.id, r.position, r.reserved_at, r.status,
        r.start_date, r.end_date,
        b.title, b.author,
        (SELECT COUNT(*) FROM reserves WHERE book_id = $1 AND status = 'RESERVED') as total_in_queue
      FROM reserves r
      JOIN books b ON r.book_id = b.id
      WHERE r.user_id = $2 AND r.book_id = $1 AND r.status = 'RESERVED'
    `;

    const result = await pool.query(query, [bookId, user.id]);

    if (result.rows.length === 0) {
      return NextResponse.json({ hasReservation: false, message: 'No reservation found' });
    }

    const reservation = result.rows[0];

    return NextResponse.json({
      hasReservation: true,
      reservation: {
        id: reservation.id,
        position: reservation.position,
        totalInQueue: reservation.total_in_queue,
        reservedAt: reservation.reserved_at,
        startDate: reservation.start_date, // ✅ Trả về frontend
        endDate: reservation.end_date,     // ✅ Trả về frontend
        status: reservation.status,
        book: {
          title: reservation.title,
          author: reservation.author
        }
      }
    });

  } catch (error) {
    console.error('Get Reserve Error:', error);
    return NextResponse.json({ error: 'System Error' }, { status: 500 });
  }
}