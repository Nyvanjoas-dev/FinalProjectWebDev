import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { publicUser } from '../lib/serialize.js';

const reportInclude = {
  reporter: { select: { id: true, firstName: true, email: true } },
  resolver: { select: { id: true, firstName: true } },
};

function serializeReport(report) {
  return { ...report, reporter: report.reporter ? publicUser(report.reporter) : null, resolver: report.resolver ? publicUser(report.resolver) : null };
}

export const submitReport = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const { targetType, targetId } = req.body;

  if (targetType === 'ITEM') {
    const item = await prisma.item.findUnique({ where: { id: targetId } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId === req.user.id) throw new ApiError(409, 'You cannot report your own item.');
    if (item.status === 'UNAVAILABLE') throw new ApiError(409, 'This item is already unavailable.');
  } else {
    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) throw new ApiError(404, 'User not found.');
    if (target.id === req.user.id) throw new ApiError(409, 'You cannot report yourself.');
    if (target.role === 'ADMIN') throw new ApiError(403, 'Administrators cannot be reported.');
  }

  const report = await prisma.report.create({
    data: {
      reporterId: req.user.id,
      targetType,
      targetId,
      reason: req.body.reason,
      details: req.body.details,
      status: 'OPEN',
    },
    include: reportInclude,
  });
  return ok(res, { report: serializeReport(report) }, 201);
});

export const listMyReports = asyncHandler(async (req, res) => {
  const reports = await req.app.locals.prisma.report.findMany({
    where: { reporterId: req.user.id },
    include: reportInclude,
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, { reports: reports.map(serializeReport) });
});

export const listReports = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const reports = await req.app.locals.prisma.report.findMany({
    where: status ? { status } : undefined,
    include: reportInclude,
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, { reports: reports.map(serializeReport) });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Report" WHERE id = ${req.params.id} FOR UPDATE`;
    const report = await tx.report.findUnique({ where: { id: req.params.id } });
    if (!report) throw new ApiError(404, 'Report not found.');
    if (report.status !== 'OPEN') throw new ApiError(409, 'This report has already been closed.');

    let resolution = '';
    let targetItemId = null;
    let targetUserId = null;
    let nextUserStatus = null;

    if (req.body.action === 'DISMISS') {
      resolution = 'Report dismissed: no violation of EMFBAI rules was found.';
    } else if (req.body.action === 'REMOVE_ITEM') {
      const itemId =
        report.targetType === 'ITEM'
          ? report.targetId
          : report.targetType === 'TRANSACTION'
            ? (await tx.transaction.findUnique({ where: { id: report.targetId } }))?.itemId
            : null;
      const item = itemId ? await tx.item.findUnique({ where: { id: itemId } }) : null;
      if (!item) throw new ApiError(404, 'The reported item no longer exists.');
      if (item.status === 'SOLD') throw new ApiError(409, 'Sold items cannot be made unavailable.');
      if (item.moderatedAt) throw new ApiError(409, 'This item is already unavailable due to moderation.');
      targetItemId = item.id;
      resolution = `Item "${item.title}" was marked unavailable by administration.`;
    } else {
      const userId =
        report.targetType === 'USER'
          ? report.targetId
          : report.targetType === 'ITEM'
            ? (await tx.item.findUnique({ where: { id: report.targetId } }))?.sellerId
            : (await tx.transaction.findUnique({ where: { id: report.targetId } }))?.sellerId;
      const user = userId ? await tx.user.findUnique({ where: { id: userId } }) : null;
      if (!user) throw new ApiError(404, 'The reported user no longer exists.');
      if (user.role === 'ADMIN') throw new ApiError(403, 'Administrators cannot be moderated.');
      if (user.status === 'BANNED') throw new ApiError(409, 'This account is already banned.');
      targetUserId = user.id;
      nextUserStatus = req.body.action === 'SUSPEND_USER' ? 'SUSPENDED' : 'BANNED';
      resolution =
        nextUserStatus === 'SUSPENDED'
          ? `${user.firstName}'s account was suspended.`
          : `${user.firstName}'s account was permanently banned.`;
    }

    const result = await tx.report.update({
      where: { id: report.id },
      data: {
        status: req.body.action === 'DISMISS' ? 'DISMISSED' : 'RESOLVED',
        resolution,
        resolvedBy: req.user.id,
        resolvedAt: new Date(),
      },
      include: reportInclude,
    });
    if (targetItemId) {
      await tx.item.update({
        where: { id: targetItemId },
        data: { status: 'UNAVAILABLE', moderatedAt: new Date() },
      });
    }
    if (targetUserId) {
      await tx.user.update({ where: { id: targetUserId }, data: { status: nextUserStatus } });
    }
    return result;
  });

  return ok(res, { report: serializeReport(updated) });
});
