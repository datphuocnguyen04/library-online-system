// api/admin/reports/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import pool from '@/lib/db';
import { maskEmails } from '@/lib/demo';
import { isDemoRequest } from '@/lib/demoRequest';

// 1. GET: Lấy tất cả báo cáo kèm thông tin Sách và Người mượn
export async function GET() {
  try {
    // Check Admin (Optional: bạn có thể thêm checkAdmin() ở đây nếu cần bảo mật chặt)
    
    const sql = `
      SELECT 
        r.id, r.reason, r.status, r.created_at,
        b.title as book_title, b.cover,
        u.name as student_name, u.email,
        l.due_date
      FROM issue_reports r
      JOIN loans l ON r.loan_id = l.id
      JOIN books b ON l.book_id = b.id
      JOIN users u ON l.user_id = u.id
      ORDER BY r.created_at DESC
    `;
    
    const result = await pool.query(sql);
    // Demo visitors see masked emails (lib/demo.ts).
    return NextResponse.json((await isDemoRequest()) ? maskEmails(result.rows) : result.rows);
  } catch (error) {
    console.error("Error fetching reports:", error);
    return NextResponse.json({ error: 'Database Error' }, { status: 500 });
  }
}

// 2. PUT: Cập nhật trạng thái (Đánh dấu đã xử lý)
export async function PUT(request: Request) {
  try {
    const { reportId, status, adminResponse } = await request.json(); // Thêm adminResponse

    // 1. Cập nhật trạng thái Report trong DB (Thêm admin_response)
    const updateReportResult = await pool.query(
      "UPDATE issue_reports SET status = $1, admin_response = $2, resolved_at = NOW() WHERE id = $3 RETURNING loan_id",
      [status, adminResponse, reportId]
    );

    if (updateReportResult.rows.length === 0) {
        return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }
    
    // 2. Lấy thông tin cần thiết để tạo Notification (user_id và book_title)
    const loanId = updateReportResult.rows[0].loan_id;
    
    const notifInfoQuery = await pool.query(`
        SELECT l.user_id, b.title AS book_title
        FROM loans l
        JOIN books b ON l.book_id = b.id
        WHERE l.id = $1
    `, [loanId]);
    
    if (notifInfoQuery.rows.length === 0) {
        // Vẫn trả về thành công nếu không tìm thấy Loan, nhưng log lỗi
        console.warn(`Loan ID ${loanId} not found during notification creation.`);
        return NextResponse.json({ message: 'Status updated, but notification skipped.' });
    }
    
    const { user_id, book_title } = notifInfoQuery.rows[0];


    // 3. 🚀 TẠO NOTIFICATION CHO STUDENT 🚀
    if (status === 'RESOLVED') {
        const title = 'Issue Resolved: ' + book_title;
        const message = `Admin has reviewed and resolved your report regarding the book "${book_title}".`;
        
        await pool.query(
            `INSERT INTO notifications (user_id, title, message, type, reference_id)
             VALUES ($1, $2, $3, $4, $5)`,
            [user_id, title, message, 'REPORT_RESOLVED', reportId]
        );
        
        console.log(`✅ Notification REPORT_RESOLVED created for user ${user_id}`);
    }

    return NextResponse.json({ message: 'Report updated and student notified.' });
  } catch (error) {
    console.error("Report Update Error:", error);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}