import pool from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { createResetToken } from "@/lib/resetToken";

export async function POST(req: NextRequest) {
  try {
    const { email, otp } = await req.json();

    const user = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );

    if (user.rowCount === 0) {
      return NextResponse.json(
        { error: "Email does not exist" },
        { status: 404 }
      );
    }

    const userId: string = user.rows[0].id;

    const validate = await pool.query(
      `SELECT id FROM otp_codes
       WHERE user_id = $1
         AND otp_code = $2
         AND is_used = FALSE
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId, otp]
    );

    if (validate.rowCount === 0) {
      return NextResponse.json(
        { error: "OTP is incorrect or has expired" },
        { status: 400 }
      );
    }

    // Mark OTP as used
    await pool.query(
      "UPDATE otp_codes SET is_used = TRUE WHERE id = $1",
      [validate.rows[0].id]
    );

    return NextResponse.json({ message: "OTP is valid", resetToken: createResetToken(userId) });

  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
