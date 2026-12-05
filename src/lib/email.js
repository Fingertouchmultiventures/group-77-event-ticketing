import nodemailer from "nodemailer";
import { DomainError } from "../domain/errors.js";

export function getPasswordResetEmailConfig() {
  const required = ["APP_BASE_URL", "SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"];
  if (required.some((key) => !process.env[key]?.trim())) {
    throw new DomainError("EMAIL_NOT_CONFIGURED", "Password reset email is not configured. Contact support.");
  }

  const port = Number(process.env.SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new DomainError("EMAIL_NOT_CONFIGURED", "Password reset email is not configured. Contact support.");
  }

  let appBaseUrl;
  try {
    appBaseUrl = new URL(process.env.APP_BASE_URL);
  } catch {
    throw new DomainError("EMAIL_NOT_CONFIGURED", "Password reset email is not configured. Contact support.");
  }
  if (!["http:", "https:"].includes(appBaseUrl.protocol)
    || (process.env.NODE_ENV === "production" && appBaseUrl.protocol !== "https:")) {
    throw new DomainError("EMAIL_NOT_CONFIGURED", "Password reset email is not configured. Contact support.");
  }

  const secureValue = process.env.SMTP_SECURE?.toLowerCase();
  if (secureValue && !["true", "false"].includes(secureValue)) {
    throw new DomainError("EMAIL_NOT_CONFIGURED", "Password reset email is not configured. Contact support.");
  }

  return {
    host: process.env.SMTP_HOST,
    port,
    secure: secureValue ? secureValue === "true" : port === 465,
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    from: process.env.SMTP_FROM,
    appBaseUrl,
  };
}

export async function sendPasswordResetEmail(to, resetUrl) {
  const config = getPasswordResetEmailConfig();
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    await transporter.sendMail({
      from: config.from,
      to,
      subject: "Reset your Group 77 password",
      text: `Use this one-time link to reset your Group 77 password. It expires in one hour:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    });
  } catch (error) {
    console.error("Password reset email delivery failed.", error.code || "SMTP_ERROR");
    throw new DomainError("EMAIL_DELIVERY_FAILED", "Unable to send the password reset email. Try again later.");
  }
}
