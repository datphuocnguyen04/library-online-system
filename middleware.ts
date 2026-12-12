import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const session = request.cookies.get('session_user')?.value;
  const path = request.nextUrl.pathname;

  // --- LOG 1: Xem middleware có chạy không và đang ở trang nào ---
  console.log(`\n🔥 [Middleware] Checking path: ${path}`);
  
  const isAuthenticated = !!session; // Biến boolean kiểm tra đã đăng nhập chưa
  let userRole = '';

  if (isAuthenticated) {
    try {
      const user = JSON.parse(session);
      // Chuẩn hóa role về chữ thường và xóa khoảng trắng
      userRole = (user.role || '').trim().toLowerCase(); 
      
      // --- LOG 2: In ra thông tin user trong cookie ---
      console.log(`   👤 User found: Role='${userRole}'`);

    } catch (e) {
      // Cookie lỗi -> Xóa và bắt login lại
      console.error("   ⚠️ Cookie Parse Error:", e);
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('session_user');
      return response;
    }
  }

  // --- LOGIC BẢO VỆ CÁC ROUTES ---

  // 1. CHƯA ĐĂNG NHẬP (Unauthenticated)
  if (!isAuthenticated) {
    if (path.startsWith('/admin') || path.startsWith('/student')) {
      console.log("   ❌ No Session found -> Redirecting to Login");
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  // 2. ĐÃ ĐĂNG NHẬP (Authenticated)

  // a) Bảo vệ ADMIN ROUTE
  if (path.startsWith('/admin')) {
    if (userRole !== 'admin') {
      console.log(`   ⛔ Access Denied! Role '${userRole}' is not 'admin' -> Redirecting to Student Dashboard`);
      return NextResponse.redirect(new URL('/student/dashboard', request.url));
    }
    console.log("   ✅ Access Granted for Admin");
  }

  // b) Bảo vệ STUDENT ROUTE (Ngăn chặn Admin/Student bị lẫn lộn)
  if (path.startsWith('/student')) {
    // Chỉ cho phép student và admin (hoặc chỉ student tùy bạn)
    if (userRole !== 'student' && userRole !== 'admin') { 
        console.log(`   ⛔ Access Denied! Role '${userRole}' is not authorized for Student view.`);
        return NextResponse.redirect(new URL('/', request.url));
    }
  }

  // c) Đã LOGIN mà cố vào /login
  if (path === '/login') {
    console.log("   🛑 Already logged in -> Redirecting to Dashboard");
    if (userRole === 'admin') {
        return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
    if (userRole === 'student') {
        return NextResponse.redirect(new URL('/student/dashboard', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Thêm /student và /login vào matcher
  matcher: ['/admin/:path*', '/student/:path*', '/login'],
};