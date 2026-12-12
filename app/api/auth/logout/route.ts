import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

// ĐỔI TÊN HÀM TỪ GET THÀNH POST
export async function POST() {
  const cookieStore = await cookies();
  
  // Xóa cookie triệt để
  cookieStore.set('session_user', '', {
    maxAge: 0, // Hết hạn ngay lập tức
    path: '/', 
  });

  return NextResponse.json({ message: 'Logged out successfully' });
}