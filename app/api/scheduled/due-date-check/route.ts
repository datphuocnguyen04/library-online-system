import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { isAuthorizedCron } from '@/lib/cron';

export async function GET(request: Request) {
  // Requires "Authorization: Bearer <CRON_SECRET>" (sent by EventBridge Scheduler)
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // 1. TRUY VẤN CƠ SỞ DỮ LIỆU
    // Tìm tất cả các khoản vay (loans) đang hoạt động ('BORROWED')
    // mà hạn trả (due_date) trừ đi ngày hiện tại (CURRENT_DATE) bằng đúng 1 ngày.
    // Lưu ý: CURRENT_DATE lấy theo múi giờ của Database Server.
    
    const sql = `
        SELECT 
            l.id AS loan_id, 
            l.user_id, 
            l.due_date,
            b.title AS book_title
        FROM loans l
        JOIN books b ON l.book_id = b.id
        WHERE l.status = 'BORROWED'
          AND (DATE(l.due_date) - CURRENT_DATE) = 1
    `;
    
    const result = await pool.query(sql);
    const loansDueInOneDay = result.rows;

    // Nếu không có sách nào đến hạn vào ngày mai, dừng lại
    if (loansDueInOneDay.length === 0) {
      return NextResponse.json({ message: 'No books found due in 1 day.' });
    }

    // 2. CHUẨN BỊ DỮ LIỆU THÔNG BÁO (Batch Insert)
    const notificationInserts = loansDueInOneDay.map(loan => {
      // Format ngày tháng để hiển thị trong tin nhắn (VD: 12/12/2025)
      const formattedDueDate = new Date(loan.due_date).toLocaleDateString('en-US'); 
      
      const title = '⏰ Reminder: Book Due Tomorrow';
      const message = `Reminder: Your book "${loan.book_title}" is due tomorrow (${formattedDueDate}). Please return it promptly to avoid penalties.`;
      
      return {
        user_id: loan.user_id,
        title: title,
        message: message,
        type: 'LOAN_DUE_REMINDER',
        reference_id: null
      };
    });

    // 3. THỰC HIỆN CHÈN HÀNG LOẠT VÀO BẢNG NOTIFICATIONS
    // Tạo câu lệnh INSERT động: ($1, $2...), ($6, $7...), ...
    const insertSql = `
        INSERT INTO notifications (user_id, title, message, type, reference_id)
        VALUES ${notificationInserts.map((_, i) => 
            `($${i * 5 + 1}, $${i * 5 + 2}, $${i * 5 + 3}, $${i * 5 + 4}, $${i * 5 + 5})`).join(', ')}
    `;
    
    // Làm phẳng mảng đối tượng thành mảng giá trị đơn lẻ cho pg driver
    const insertValues = notificationInserts.flatMap(n => [
        n.user_id, n.title, n.message, n.type, n.reference_id
    ]);

    await pool.query(insertSql, insertValues);

    // 4. TRẢ VỀ KẾT QUẢ
    return NextResponse.json({ 
        message: `Successfully created reminders for ${loansDueInOneDay.length} loans due tomorrow.`,
        count: loansDueInOneDay.length
    });

  } catch (error) {
    console.error('Scheduled Due Date Check Error:', error);
    return NextResponse.json({ error: 'Internal server error during scheduling process' }, { status: 500 });
  }
}