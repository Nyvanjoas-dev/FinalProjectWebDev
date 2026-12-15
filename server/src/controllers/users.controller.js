import { ApiError, asyncHandler, ok } from '../lib/http.js';

export const getPublicProfile = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const user = await prisma.user.findUnique({
    where: { id: req.params.userId },
    select: { id: true, firstName: true, role: true, status: true, joinedAt: true },
  });
  if (!user) throw new ApiError(404, 'Member not found.');

  const summary = await prisma.review.aggregate({
    where: { reviewedUserId: user.id },
    _count: { _all: true },
    _avg: { rating: true },
  });

  return ok(res, {
    user,
    summary: {
      count: summary._count._all,
      average: summary._avg.rating ? Number(summary._avg.rating.toFixed(2)) : 0,
    },
  });
});
