import pool from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { sendMail } from "@/lib/mailer";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    // 1. Kiểm tra Email trong DB
    const user = await pool.query(
      "SELECT id, email, name FROM users WHERE email = $1",
      [email]
    );

    if (user.rowCount === 0) {
      return NextResponse.json(
        { error: "Email address not found in our system." },
        { status: 404 }
      );
    }

    const userId: string = user.rows[0].id;
    const userName: string = user.rows[0].name || "Student";

    // Chống spam: chỉ cho gửi lại sau 60 giây
    const recent = await pool.query(
      `SELECT 1 FROM otp_codes WHERE user_id = $1 AND created_at > NOW() - INTERVAL '60 seconds'`,
      [userId]
    );
    if ((recent.rowCount ?? 0) > 0) {
      return NextResponse.json(
        { error: "Please wait 60 seconds before requesting a new code." },
        { status: 429 }
      );
    }

    // 2. Tạo mã OTP (6 số) bằng bộ sinh số ngẫu nhiên an toàn
    const otp: string = crypto.randomInt(100000, 1000000).toString();

    // 3. Vô hiệu hoá mã cũ, lưu mã mới (Hết hạn sau 10 phút)
    await pool.query("UPDATE otp_codes SET is_used = TRUE WHERE user_id = $1 AND is_used = FALSE", [userId]);
    await pool.query(
      `INSERT INTO otp_codes (user_id, otp_code, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '10 minutes')`,
      [userId, otp]
    );

    // 6. Gửi Email với giao diện HTML đẹp
    await sendMail({
      to: email,
      category: "OTP",
      text: `Your Troy University Library verification code is ${otp}. It expires in 10 minutes.`,
      subject: "🔐 Your Verification Code - Troy University Library",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #F8F9FC; }
            .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.08); border: 1px solid #eee; }
            .header { background-color: #8A2432; padding: 30px; text-align: center; }
            .header h1 { color: #ffffff; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 1px; }
            .content { padding: 40px 30px; text-align: center; }
            .greeting { font-size: 18px; color: #555; margin-bottom: 20px; }
            .otp-box { 
              background-color: #FFF5F5; 
              border: 2px dashed #8A2432; 
              border-radius: 12px; 
              padding: 20px; 
              margin: 30px 0; 
              display: inline-block;
            }
            .otp-code { 
              font-family: 'Courier New', monospace; 
              font-size: 36px; 
              font-weight: 800; 
              color: #8A2432; 
              letter-spacing: 8px; 
              margin: 0; 
            }
            .warning { font-size: 13px; color: #888; margin-top: 30px; }
            .footer { background-color: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; }
          </style>
        </head>
        <body>
          <div class="container">
            
            <div class="header">
               <h1>TROY LIBRARY SYSTEM</h1>
            </div>

            <div class="content">
              <p class="greeting">Hi <strong>${userName}</strong>,</p>
              <p>We received a request to reset your password or verify your account. Use the code below to complete the process.</p>
              
              <div class="otp-box">
                <p class="otp-code">${otp}</p>
              </div>

              <p style="font-size: 14px; color: #666;">
                This code will expire in <strong>10 minutes</strong>.
              </p>

              <p class="warning">
                If you did not request this code, please ignore this email or contact support if you have concerns.
              </p>
            </div>

            <div class="footer">
              <p>&copy; ${new Date().getFullYear()} Troy University Library. All rights reserved.</p>
              <p>This is an automated message, please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    return NextResponse.json({ message: "OTP has been sent to your email" });
    
  } catch (err) {
    // Log only a summary: the full error contains the email body (and the OTP code)
    const e = err as { message?: string; cause?: { response?: { status?: number; data?: unknown } } };
    console.error("OTP Error:", e?.message, e?.cause?.response?.status ?? "", JSON.stringify(e?.cause?.response?.data ?? ""));
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}