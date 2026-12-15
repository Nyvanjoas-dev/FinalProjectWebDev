import { randomUUID } from 'node:crypto';
import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { publicUser } from '../lib/serialize.js';

function slugify(value) {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `category-${randomUUID()}`;
}

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await req.app.locals.prisma.category.findMany({ orderBy: { name: 'asc' } });
  return ok(res, { categories });
});

export const getStats = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const [users, sellers, pendingApplications, activeItems, openReports, pendingResets] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'SELLER' } }),
    prisma.sellerApplication.count({ where: { status: 'PENDING' } }),
    prisma.item.count({ where: { status: 'ACTIVE' } }),
    prisma.report.count({ where: { status: 'OPEN' } }),
    prisma.passwordResetToken.count({ where: { usedAt: null, expiresAt: { gt: new Date() } } }),
  ]);
  return ok(res, { stats: { users, sellers, pendingApplications, activeItems, openReports, pendingResets } });
});

export const listUsers = asyncHandler(async (req, res) => {
  const users = await req.app.locals.prisma.user.findMany({
    select: {
      id: true,
      firstName: true,
      email: true,
      role: true,
      status: true,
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
    if (user.status === 'BANNED') throw new ApiError(409, 'Permanently banned accounts cannot be changed.');
    if (user.status === req.body.status) throw new ApiError(409, 'This account already has that status.');
    return tx.user.update({ where: { id: user.id }, data: { status: req.body.status } });
  });
  return ok(res, { user: publicUser(updated) });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await req.app.locals.prisma.category.create({
    data: { name: req.body.name, slug: slugify(req.body.name), appliesTo: req.body.appliesTo },
  });
  return ok(res, { category }, 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const category = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Category" WHERE id = ${req.params.id} FOR UPDATE`;
    const existing = await tx.category.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new ApiError(404, 'Category not found.');

    const name = req.body.name ?? existing.name;
    const appliesTo = req.body.appliesTo ?? existing.appliesTo;
    if (appliesTo !== 'BOTH') {
      const incompatibleType = appliesTo === 'OBJECT' ? 'SERVICE' : 'OBJECT';
      const incompatibleItem = await tx.item.findFirst({
        where: { categoryId: existing.id, type: incompatibleType },
        select: { id: true },
      });
      if (incompatibleItem) {
        throw new ApiError(409, 'This category is already used by items of another type.');
      }
    }

    return tx.category.update({
      where: { id: existing.id },
      data: {
        name,
        slug: req.body.name ? slugify(req.body.name) : existing.slug,
        appliesTo,
      },
    });
  });
  return ok(res, { category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const category = await prisma.category.findUnique({ where: { id: req.params.id }, include: { _count: { select: { items: true } } } });
  if (!category) throw new ApiError(404, 'Category not found.');
  if (category._count.items > 0) throw new ApiError(409, 'A category used by items cannot be deleted.');
  await prisma.category.delete({ where: { id: category.id } });
  return ok(res, { message: 'Category deleted.' });
});
