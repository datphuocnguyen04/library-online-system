import { MailtrapClient } from "mailtrap";
import nodemailer from "nodemailer";

// Email for the whole app (OTP codes, support form).
//
// Provider is chosen from env vars (see .env.local):
//   MAILTRAP_TOKEN set            -> Mailtrap Email API (real delivery; use this in production)
//   + MAILTRAP_SANDBOX_ID set     -> Mailtrap Sandbox via API (emails are caught, not delivered; dev/tests)
//   MAILTRAP_TOKEN not set        -> plain SMTP with EMAIL_HOST / EMAIL_PORT / EMAIL_USER / EMAIL_PASS

export type MailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  category?: string; // shows up in Mailtrap logs/analytics, e.g. "OTP"
};

const fromEmail = process.env.MAIL_FROM_EMAIL || process.env.EMAIL_USER || "";
const fromName = process.env.MAIL_FROM_NAME || "Troy University Library";

const sandboxId = process.env.MAILTRAP_SANDBOX_ID ? Number(process.env.MAILTRAP_SANDBOX_ID) : undefined;

const mailtrap = process.env.MAILTRAP_TOKEN
  ? new MailtrapClient({
      token: process.env.MAILTRAP_TOKEN,
      ...(sandboxId ? { sandbox: true, sandboxId } : {}),
    })
  : null;

const smtpPort = parseInt(process.env.EMAIL_PORT || "465", 10);
const smtp = mailtrap
  ? null
  : nodemailer.createTransport({
      host: process.env.EMAIL_HOST || "smtp.gmail.com",
      port: smtpPort,
      secure: smtpPort === 465, // 465 = SSL, 587/2525 = STARTTLS
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
    });

export async function sendMail({ to, subject, html, text, replyTo, category }: MailInput) {
  if (!fromEmail) throw new Error("MAIL_FROM_EMAIL is not set");

  if (mailtrap) {
    return mailtrap.send({
      from: { email: fromEmail, name: fromName },
      to: [{ email: to }],
      subject,
      html,
      ...(text ? { text } : {}),
      ...(replyTo ? { reply_to: { email: replyTo } } : {}),
      ...(category ? { category } : {}),
    });
  }

  return smtp!.sendMail({ from: `"${fromName}" <${fromEmail}>`, to, subject, html, text, replyTo });
}
