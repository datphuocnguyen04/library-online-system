import { NextResponse } from "next/server";
import { sendMail } from "@/lib/mailer";

// Everything the visitor typed is escaped before it goes into the HTML email,
// so it can't add links, images or other markup to the admin's inbox.
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const LIMITS = { firstName: 100, lastName: 100, email: 254, subject: 200, message: 5000 } as const;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const fields = {} as Record<keyof typeof LIMITS, string>;
    for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
      const value = body?.[key];
      if (typeof value !== "string" || !value.trim()) {
        return NextResponse.json({ error: "Please fill in every field." }, { status: 400 });
      }
      if (value.length > LIMITS[key]) {
        return NextResponse.json({ error: `The ${key} field is too long.` }, { status: 400 });
      }
      fields[key] = value.trim();
    }
    if (!EMAIL_PATTERN.test(fields.email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    // Line breaks are removed from text that goes into the subject header.
    const oneLine = (v: string) => v.replace(/[\r\n]+/g, " ");
    const firstName = escapeHtml(fields.firstName);
    const lastName = escapeHtml(fields.lastName);
    const email = escapeHtml(fields.email);
    const subject = escapeHtml(fields.subject);
    const message = escapeHtml(fields.message);

    await sendMail({
      to: process.env.ADMIN_EMAIL!,
      replyTo: fields.email,
      category: "Support",
      subject: oneLine(`[NEW SUPPORT REQUIRE] - ${fields.subject} - ${fields.firstName} ${fields.lastName}`),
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
  } catch (error) {
    console.error("Email Error:", error);
    // Details stay in the server log; the visitor gets a generic message.
    return NextResponse.json({ error: "Could not send your message. Please try again later." }, { status: 500 });
  }
}