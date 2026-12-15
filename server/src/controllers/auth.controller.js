import { env } from '../config/env.js';
import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { publicUser } from '../lib/serialize.js';
import { createResetToken, hashResetToken, signJwt } from '../lib/token.js';

const RESET_LIFETIME_MS = 30 * 60 * 1000;

function authResponse(user) {
  return { user: publicUser(user), token: signJwt({ sub: user.id, role: user.role, ver: user.tokenVersion }) };
}

export const register = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const existing = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (existing) throw new ApiError(409, 'An account with this email address already exists.');

  const user = await prisma.user.create({
    data: {
      firstName: req.body.firstName,
      email: req.body.email,
      passwordHash: await hashPassword(req.body.password),
      role: 'BUYER',
      status: 'ACTIVE',
    },
  });

  return ok(res, authResponse(user), 201);
});

export const login = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (!user || !(await verifyPassword(req.body.password, user.passwordHash))) {
    throw new ApiError(401, 'Incorrect email address or password.');
  }
  if (user.status === 'SUSPENDED') throw new ApiError(403, 'This account is suspended.');
  if (user.status === 'BANNED') throw new ApiError(403, 'This account has been permanently banned.');
  return ok(res, authResponse(user));
});

export const me = asyncHandler(async (req, res) => ok(res, { user: publicUser(req.user) }));

export const logout = asyncHandler(async (req, res) => ok(res, { message: 'Logged out.' }));

export const forgotPassword = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  const genericMessage = 'If an account exists for that email, a reset link has been sent.';

  if (user && user.status !== 'BANNED') {
    const { token, tokenHash } = createResetToken();
    const expiresAt = new Date(Date.now() + RESET_LIFETIME_MS);
    const reset = await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    try {
      const resetUrl = new URL('/reset-password', env.APP_URL);
      resetUrl.searchParams.set('token', token);
      await req.app.locals.mailer.sendPasswordResetEmail({
        to: user.email,
        resetUrl: resetUrl.toString(),
      });
      await prisma.passwordResetToken.updateMany({
        where: { userId: user.id, id: { not: reset.id }, createdAt: { lt: reset.createdAt }, usedAt: null },
        data: { usedAt: new Date() },
      });
    } catch (error) {
      await prisma.passwordResetToken.delete({ where: { id: reset.id } });
      console.error('[EMFBAI] Unable to send password reset email:', error);
    }
  }

  return ok(res, { message: genericMessage });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const tokenHash = hashResetToken(req.body.token);
  const passwordHash = await hashPassword(req.body.password);
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    const reset = await tx.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!reset || reset.usedAt) throw new ApiError(400, 'This password reset link is invalid.');
    if (reset.expiresAt.getTime() <= Date.now()) {
      throw new ApiError(400, 'This password reset link has expired.');
    }

    const consumed = await tx.passwordResetToken.updateMany({
      where: { id: reset.id, usedAt: null },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) throw new ApiError(400, 'This password reset link is invalid.');

    await tx.user.update({
      where: { id: reset.userId },
      data: { passwordHash, tokenVersion: { increment: 1 } },
    });
    await tx.passwordResetToken.updateMany({
      where: { userId: reset.userId, usedAt: null },
      data: { usedAt: now },
    });
  });

  return ok(res, { message: 'Password updated. You can now sign in.' });
});
