import pool from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { verifyResetToken } from "@/lib/resetToken";

export async function POST(req: NextRequest) {
  try {
    const { resetToken, password } = await req.json();

    // Chỉ cho đổi mật khẩu khi đã xác thực OTP (token do /api/verify-otp cấp)
    const userId = verifyResetToken(resetToken);
    if (!userId) {
      return NextResponse.json(
        { error: "Phiên đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu mã OTP mới." },
        { status: 401 }
      );
    }

    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json({ error: "Mật khẩu phải có ít nhất 6 ký tự" }, { status: 400 });
    }

    const hashed = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2",
      [hashed, userId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Email không tồn tại" }, { status: 404 });
    }

    return NextResponse.json({ message: "Đổi mật khẩu thành công" });

  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server lỗi" }, { status: 500 });
  }
}
