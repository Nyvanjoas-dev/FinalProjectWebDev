import { z } from 'zod';

const id = z.string().trim().min(1).max(128);
const shortText = z.string().trim().min(1).max(2000);
const optionalText = z.string().trim().max(2000).optional().default('');
const money = z.coerce.number().finite().positive().max(1_000_000);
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

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().length(64),
  password: passwordSchema,
});

export const itemSchema = z.object({
  title: z.string().trim().min(5).max(90),
  description: optionalText,
  type: z.enum(['OBJECT', 'SERVICE']),
  categoryId: id,
  price: money.nullish(),
  priceType: z.enum(['FIXED', 'HOURLY', 'QUOTE']),
  condition: z.enum(['NEW', 'USED']).nullish(),
});

export const itemStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SOLD', 'UNAVAILABLE']),
});

export const moderationStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'UNAVAILABLE']),
});

export const itemQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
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

export const reportStatusQuerySchema = z.object({
  status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']).optional(),
});

export const supportStatusQuerySchema = z.object({
  status: z.enum(['OPEN', 'ANSWERED', 'CLOSED']).optional(),
});

export const conversationSchema = z.object({ itemId: id });
export const messageSchema = z.object({ text: z.string().trim().min(1).max(2000) });
export const offerSchema = z.object({ itemId: id, amount: money, message: optionalText });
export const offerResponseSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT', 'COUNTER']),
  amount: money.optional(),
  message: optionalText,
});
export const disputeSchema = z.object({ reason: z.string().trim().min(10).max(2000) });
export const reviewSchema = z.object({
  transactionId: id,
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1000),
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

export const reportSchema = z.object({
  targetType: z.enum(['ITEM', 'USER']),
  targetId: id,
  reason: shortText,
  details: z.string().trim().min(10).max(2000),
});

export const reportResolutionSchema = z.object({
  action: z.enum(['DISMISS', 'REMOVE_ITEM', 'SUSPEND_USER', 'BAN_USER']),
});

export const supportSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  category: z.string().trim().min(2).max(80),
  message: z.string().trim().min(10).max(2000),
});

export const supportReplySchema = z.object({ reply: z.string().trim().min(2).max(2000) });
export const userStatusSchema = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'BANNED']) });

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  appliesTo: z.enum(['OBJECT', 'SERVICE', 'BOTH']),
});

export const categoryUpdateSchema = categorySchema.partial();
