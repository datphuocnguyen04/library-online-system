import pool from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { verifyResetToken } from "@/lib/resetToken";
import { openPasswordFields } from "@/lib/secureField";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { resetToken } = body;
    // Password arrives RSA-encrypted (see lib/secureField.ts)
    const opened = openPasswordFields(body, ['password'] as const);
    if (!opened.ok) return NextResponse.json({ error: opened.error }, { status: 400 });
    const { password } = opened.values;

    // Chỉ cho đổi mật khẩu khi đã xác thực OTP (token do /api/verify-otp cấp)
    const userId = verifyResetToken(resetToken);
    if (!userId) {
      return NextResponse.json(
        { error: "Password reset session is invalid or has expired. Please request a new OTP code." },
        { status: 401 }
      );
    }

    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const hashed = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "UPDATE users SET password = $1, updated_at = NOW() WHERE id = $2",
      [hashed, userId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Email does not exist" }, { status: 404 });
    }

    return NextResponse.json({ message: "Password changed successfully" });

  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
