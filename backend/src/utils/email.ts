import { Resend } from "resend";

const required = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not configured`);
  return value;
};

export async function sendPasswordResetEmail(
  email: string,
  name: string,
  resetUrl: string,
) {
  const resend = new Resend(required("RESEND_API_KEY"));
  const from = required("EMAIL_FROM");

  let result;
  try {
    result = await resend.emails.send({
      from,
      to: email,
      subject: "Reset your Komorebi password",
      text: `Hello ${name},\n\nUse this link to reset your password. It expires in 30 minutes.\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Hello ${escapeHtml(name)},</p><p>Use the link below to reset your password. It expires in 30 minutes.</p><p><a href="${escapeHtml(resetUrl)}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
    });
  } catch (error) {
    console.error("[email] Resend API request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }

  if (result.error) {
    console.error("[email] Resend rejected password reset message", {
      errorName: result.error.name,
      statusCode: result.error.statusCode,
      message: result.error.message,
    });
    throw new Error("Resend rejected the password reset email");
  }

  console.info("[email] Resend accepted password reset message", {
    emailId: result.data?.id,
    from,
  });
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}
