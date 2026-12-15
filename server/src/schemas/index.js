import { z } from 'zod';
import { CATEGORY_IDS } from '../data/categories.js';

const id = z.string().trim().min(1).max(128);
const optionalText = z.string().trim().max(2000).optional().default('');
const money = z.coerce.number().finite().positive().max(1_000_000);
const categoryId = z.enum(CATEGORY_IDS);
const passwordSchema = z
  .string()
  .min(8)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 bytes.');

export const registerSchema = z.object({
  firstName: z.string().trim().min(2).max(60),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const itemSchema = z.object({
  title: z.string().trim().min(5).max(90),
  description: optionalText,
  type: z.enum(['OBJECT', 'SERVICE']),
  categoryId,
  price: money.nullish(),
  priceType: z.enum(['FIXED', 'HOURLY', 'QUOTE']),
  condition: z.enum(['NEW', 'USED']).nullish(),
});

export const itemStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SOLD', 'UNAVAILABLE']),
});

export const moderationStatusSchema = z.object({
  adminDisabled: z.boolean(),
});

export const itemQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: categoryId.optional(),
  type: z.enum(['OBJECT', 'SERVICE']).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(24),
});

export const adminItemQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(['ACTIVE', 'SOLD', 'UNAVAILABLE']).optional(),
  type: z.enum(['OBJECT', 'SERVICE']).optional(),
});

export const conversationSchema = z.object({ itemId: id });
export const messageSchema = z.object({ text: z.string().trim().min(1).max(2000) });
export const offerSchema = z.object({ itemId: id, amount: money, message: optionalText });
export const offerResponseSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT']),
});

export const sellerApplicationSchema = z.object({
  lastName: z.string().trim().min(2).max(60),
  identityNumber: z.string().trim().min(6).max(60),
  city: z.string().trim().min(2).max(80),
  neighborhood: z.string().trim().min(2).max(80),
});

export const applicationReviewSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().trim().max(1000).optional().default(''),
});

export const userStatusSchema = z.object({
  disabled: z.boolean(),
});
