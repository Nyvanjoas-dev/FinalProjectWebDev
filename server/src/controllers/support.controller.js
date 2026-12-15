import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { publicUser } from '../lib/serialize.js';

const supportInclude = {
  user: { select: { id: true, firstName: true, email: true } },
  admin: { select: { id: true, firstName: true } },
};

function serializeSupport(message) {
  return { ...message, user: message.user ? publicUser(message.user) : null, admin: message.admin ? publicUser(message.admin) : null };
}

export const submitSupportMessage = asyncHandler(async (req, res) => {
  const message = await req.app.locals.prisma.supportMessage.create({
    data: { ...req.body, userId: req.user.id, status: 'OPEN' },
    include: supportInclude,
  });
  return ok(res, { message: serializeSupport(message) }, 201);
});

export const listMySupportMessages = asyncHandler(async (req, res) => {
  const messages = await req.app.locals.prisma.supportMessage.findMany({
    where: { userId: req.user.id },
    include: supportInclude,
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, { messages: messages.map(serializeSupport) });
});

export const listSupportMessages = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const messages = await req.app.locals.prisma.supportMessage.findMany({
    where: status ? { status } : undefined,
    include: supportInclude,
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, { messages: messages.map(serializeSupport) });
});

export const replyToSupportMessage = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const message = await prisma.supportMessage.findUnique({ where: { id: req.params.id } });
  if (!message) throw new ApiError(404, 'Support request not found.');
  if (message.status === 'CLOSED') throw new ApiError(409, 'Closed support requests cannot be changed.');
  const updated = await prisma.supportMessage.update({
    where: { id: message.id },
    data: { adminReply: req.body.reply, repliedAt: new Date(), repliedBy: req.user.id, status: 'ANSWERED' },
    include: supportInclude,
  });
  return ok(res, { message: serializeSupport(updated) });
});

export const closeSupportMessage = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const message = await prisma.supportMessage.findUnique({ where: { id: req.params.id } });
  if (!message) throw new ApiError(404, 'Support request not found.');
  const updated = await prisma.supportMessage.update({
    where: { id: message.id },
    data: { status: 'CLOSED' },
    include: supportInclude,
  });
  return ok(res, { message: serializeSupport(updated) });
});
