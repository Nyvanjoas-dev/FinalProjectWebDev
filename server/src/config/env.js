import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  APP_URL: z.string().url().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_SECURE: z
    .preprocess((value) => {
      if (value === undefined) return 'false';
      if (typeof value === 'boolean') return value ? 'true' : 'false';
      return String(value).toLowerCase();
    }, z.enum(['true', 'false']))
    .transform((value) => value === 'true'),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  MAIL_FROM: z.string().default('EMFBAI <no-reply@emfbai.local>'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('\n');
  throw new Error(`Invalid environment configuration:\n${details}`);
}

if (parsed.data.NODE_ENV === 'production') {
  if (!parsed.data.APP_URL.startsWith('https://')) {
    throw new Error('APP_URL must use HTTPS in production.');
  }
  if (!parsed.data.SMTP_HOST) {
    throw new Error('SMTP_HOST is required in production for password reset emails.');
  }
}

export const env = Object.freeze(parsed.data);
