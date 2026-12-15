import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { publicUser } from '../lib/serialize.js';
import { signJwt } from '../lib/token.js';

function authResponse(user) {
  return { user: publicUser(user), token: signJwt(user.id) };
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
      disabled: false,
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
  if (user.disabled) throw new ApiError(403, 'This account is disabled.');
  return ok(res, authResponse(user));
});

export const me = asyncHandler(async (req, res) => ok(res, { user: publicUser(req.user) }));
