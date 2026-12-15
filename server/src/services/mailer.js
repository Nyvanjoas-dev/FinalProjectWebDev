import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transport = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;

export async function sendPasswordResetEmail({ to, resetUrl }) {
  if (process.env.NODE_ENV === 'production' && !transport) {
    throw new Error('Password reset email transport is not configured.');
  }

  if (!transport) {
    if (process.env.NODE_ENV !== 'test') {
      console.info(`[EMFBAI] Password reset link for ${to}: ${resetUrl}`);
    }
    return { delivered: false, development: true };
  }

  await transport.sendMail({
    from: env.MAIL_FROM,
    to,
    subject: 'Reset your EMFBAI password',
    text: `Use this link to reset your EMFBAI password: ${resetUrl}\n\nThe link expires in 30 minutes. If you did not request it, ignore this email.`,
  });

  return { delivered: true };
}

export const defaultMailer = { sendPasswordResetEmail };
