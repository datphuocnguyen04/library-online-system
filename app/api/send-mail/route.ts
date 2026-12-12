import { NextResponse } from "next/server";
import { sendMail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const { firstName, lastName, email, subject, message } = await req.json();

    await sendMail({
      to: process.env.ADMIN_EMAIL!,
      replyTo: email,
      category: "Support",
      subject: `[NEW SUPPORT REQUIRE] - ${subject} - ${firstName} ${lastName}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background: #f4f4f4;">
          <div style="max-width: 600px; margin: auto; background: #fff; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
            <div style="background: #8B0000; padding: 20px;">
              <h2 style="color: white; margin: 0; font-size: 22px;">📬 New Contact Message</h2>
            </div>
            <div style="padding: 25px;">
              <p style="font-size: 15px; color: #444;">You have received a new message from the library contact form.</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
              <p><b style="color:#8B0000;">First Name:</b> ${firstName}</p>
              <p><b style="color:#8B0000;">Last Name:</b> ${lastName}</p>
              <p><b style="color:#8B0000;">Email:</b> ${email}</p>
              <p><b style="color:#8B0000;">Subject:</b> ${subject}</p>
              <div style="margin-top: 20px; padding: 15px; background: #fff5f5; border-left: 4px solid #8B0000; border-radius: 6px; font-size: 14px;">
                <b style="color:#8B0000;">Message:</b>
                <p style="margin-top: 8px; white-space: pre-line;">${message}</p>
              </div>
            </div>
            <div style="background: #8B0000; padding: 12px; text-align: center;">
              <p style="color: #ffecec; font-size: 12px; margin: 0;">This notification was generated automatically by the Library System.</p>
            </div>
          </div>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Email Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}