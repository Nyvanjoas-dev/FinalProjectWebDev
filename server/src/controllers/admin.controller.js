import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { publicUser } from '../lib/serialize.js';

export const listUsers = asyncHandler(async (req, res) => {
  const users = await req.app.locals.prisma.user.findMany({
    select: {
      id: true,
      firstName: true,
      email: true,
      role: true,
      disabled: true,
      joinedAt: true,
      applications: { orderBy: { submittedAt: 'desc' }, take: 1 },
    },
    orderBy: { joinedAt: 'desc' },
  });
  return ok(res, { users: users.map((user) => ({ ...publicUser(user), application: user.applications[0] || null })) });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${req.params.id} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw new ApiError(404, 'User not found.');
    if (user.role === 'ADMIN') throw new ApiError(403, 'Administrator accounts cannot be moderated.');
    if (user.disabled === req.body.disabled) throw new ApiError(409, 'This account already has that status.');
    return tx.user.update({ where: { id: user.id }, data: { disabled: req.body.disabled } });
  });
  return ok(res, { user: publicUser(updated) });
});
