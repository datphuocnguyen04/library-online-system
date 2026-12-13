import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifiedSessionJson, SESSION_COOKIE } from "@/lib/session";
import pool from '@/lib/db';

// Middleware check Admin
async function checkAdmin() {
  const cookieStore = await cookies();
  const sessionData = await verifiedSessionJson(cookieStore.get(SESSION_COOKIE)?.value);
  if (!sessionData) return null;
  const user = JSON.parse(sessionData);
  return user.role === 'admin';
}

// GET: Lấy cấu hình hiện tại để hiển thị lên Form
export async function GET() {
  try {
    // Lấy dòng đầu tiên (ID=1)
    const res = await pool.query('SELECT * FROM settings WHERE id = 1');
    
    // Nếu chưa có dữ liệu (lần đầu chạy), trả về mặc định
    if (res.rows.length === 0) {
        return NextResponse.json({ 
            libraryName: 'Troy University Library', 
            finePerDay: 5, 
            maxLoanDays: 14, 
            maintenanceMode: false 
        });
    }

    const s = res.rows[0];
    return NextResponse.json({
      libraryName: s.library_name,
      finePerDay: parseFloat(s.fine_per_day),
      maxLoanDays: s.max_loan_days,
      maintenanceMode: s.maintenance_mode
    });

  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// PUT: Lưu cấu hình mới
export async function PUT(request: Request) {
  if (!await checkAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { libraryName, finePerDay, maxLoanDays, maintenanceMode } = await request.json();

    // Cập nhật dòng ID=1
    await pool.query(
      `UPDATE settings 
       SET library_name = $1, fine_per_day = $2, max_loan_days = $3, maintenance_mode = $4, updated_at = NOW() 
       WHERE id = 1`,
      [libraryName, finePerDay, maxLoanDays, maintenanceMode]
    );

    return NextResponse.json({ message: 'Settings saved!' });
  } catch (error) {
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}