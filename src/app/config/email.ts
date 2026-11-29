import { Resend } from "resend";
import { generateAIReply } from "./aiReply.js";
import { env } from "./env.js";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
const fromEmail = env.FROM_EMAIL;

const getFallbackTemplate = (name: string): string => {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0a0f1e;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #f97316, #ef4444); padding: 40px 30px; border-radius: 20px 20px 0 0; text-align: center;">
      <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 700;">Message Received!</h1>
      <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">I'll get back to you soon</p>
    </div>
    <div style="background: #111827; padding: 30px; border-radius: 0 0 20px 20px; border: 1px solid #1f2937; border-top: none;">
      <p style="color: #ffffff; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
        Hi <strong style="color: #f97316;">${name}</strong>,
      </p>
      <p style="color: #ffffff; font-size: 15px; line-height: 1.8; margin: 0 0 20px 0;">
        Thank you for reaching out! I've received your message and will review it as soon as possible.
      </p>
      <p style="color: #ffffff; font-size: 15px; line-height: 1.8; margin: 0 0 20px 0;">
        I typically respond within <strong style="color: #f97316;">24-48 hours</strong>. If your matter is urgent, feel free to connect with me on LinkedIn.
      </p>
      <div style="border-top: 1px solid #1f2937; margin: 25px 0;"></div>
      <div style="text-align: center; margin-bottom: 20px;">
        <p style="color: #9ca3af; font-size: 14px; margin: 0 0 15px 0;">Connect with me:</p>
        <a href="https://moshiur.pro" style="display: inline-block; background: #f97316; color: white; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; margin: 0 5px;">Website</a>
        <a href="https://www.linkedin.com/in/moshiurrahmandeap" style="display: inline-block; background: #1f2937; color: white; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; margin: 0 5px; border: 1px solid #374151;">LinkedIn</a>
        <a href="https://github.com/moshiurrahmandeap11" style="display: inline-block; background: #1f2937; color: white; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; margin: 0 5px; border: 1px solid #374151;">GitHub</a>
      </div>
      <div style="border-top: 1px solid #1f2937; padding-top: 20px; text-align: center;">
        <p style="color: #6b7280; font-size: 12px; margin: 0 0 5px 0;">
          This is an automated reply. Please do not reply to this email.
        </p>
        <p style="color: #6b7280; font-size: 12px; margin: 0;">
          © ${new Date().getFullYear()} Moshiur Rahman DEAP. All rights reserved.
        </p>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const sendAutoReplyEmail = async (
  to: string,
  name: string,
  message: string
): Promise<void> => {
  if (!resend) {
    console.warn("RESEND_API_KEY not set, skipping auto-reply email.");
    return;
  }

  let htmlContent: string | null = null;
  let usedAI = false;

  const aiReply = await generateAIReply({ name, email: to, message });
  if (aiReply && (aiReply.includes("<!DOCTYPE html>") || aiReply.includes("<html"))) {
    htmlContent = aiReply;
    usedAI = true;
  }

  if (!htmlContent) {
    htmlContent = getFallbackTemplate(name);
  }

  const subject = usedAI
    ? "Re: Your Message - Moshiur Rahman DEAP"
    : "Thank You for Contacting Me!";

  const { error } = await resend.emails.send({
    from: `"Moshiur Rahman" <${fromEmail}>`,
    to,
    subject,
    html: htmlContent,
  });

  if (error) {
    throw new Error(error.message);
  }
};

export interface INotificationContact {
  name: string;
  email: string;
  message: string;
  createdAt: Date;
}

export const sendNotificationEmail = async (
  contactData: INotificationContact
): Promise<void> => {
  if (!resend) {
    console.warn("RESEND_API_KEY not set, skipping notification email.");
    return;
  }

  const { error } = await resend.emails.send({
    from: `"Portfolio Contact" <${fromEmail}>`,
    to: env.PERSONAL_EMAIL || fromEmail,
    subject: `New Contact Message from ${contactData.name}`,
    html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0a0f1e;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #000000, #000000); padding: 30px; border-radius: 20px 20px 0 0; text-align: center;">
      <h1 style="color: white; margin: 0; font-size: 24px; font-weight: 700;">New Contact Message</h1>
      <p style="color: rgba(255,255,255,0.8); margin: 8px 0 0 0; font-size: 14px;">You received a new message from your portfolio</p>
    </div>
    <div style="background: #111827; padding: 30px; border-radius: 0 0 20px 20px; border: 1px solid #1f2937; border-top: none;">
      <div style="background: #1a1f2e; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
        <div style="margin-bottom: 15px;">
          <p style="color: #6b7280; font-size: 12px; margin: 0 0 3px 0; text-transform: uppercase; letter-spacing: 1px;">From</p>
          <p style="color: #f97316; font-size: 16px; font-weight: 600; margin: 0;">${contactData.name}</p>
        </div>
        <div style="margin-bottom: 15px;">
          <p style="color: #6b7280; font-size: 12px; margin: 0 0 3px 0; text-transform: uppercase; letter-spacing: 1px;">Email</p>
          <a href="mailto:${contactData.email}" style="color: #60a5fa; font-size: 15px; text-decoration: none; font-weight: 500;">${contactData.email}</a>
        </div>
        <div>
          <p style="color: #6b7280; font-size: 12px; margin: 0 0 3px 0; text-transform: uppercase; letter-spacing: 1px;">Date</p>
          <p style="color: #9ca3af; font-size: 14px; margin: 0;">${new Date(contactData.createdAt).toLocaleString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}</p>
        </div>
      </div>
      <div style="background: #1a1f2e; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
        <p style="color: #6b7280; font-size: 12px; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 1px;">Message</p>
        <p style="color: #ffffff; font-size: 15px; line-height: 1.7; margin: 0; white-space: pre-wrap; word-break: break-word;">${contactData.message}</p>
      </div>
      <div style="text-align: center;">
        <a href="mailto:${contactData.email}" style="display: inline-block; background: #f97316; color: white; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; margin: 0 5px;">Reply Now</a>
        <a href="https://moshiur.pro/admin/moshiur/contacts" style="display: inline-block; background: #1f2937; color: white; text-decoration: none; padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; margin: 0 5px; border: 1px solid #374151;">View in Dashboard</a>
      </div>
    </div>
  </div>
</body>
</html>`,
  });

  if (error) {
    throw new Error(error.message);
  }
};
