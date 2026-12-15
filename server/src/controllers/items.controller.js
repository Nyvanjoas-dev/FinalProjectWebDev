import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { decimalToNumber, publicUser } from '../lib/serialize.js';

const itemInclude = {
  category: true,
  seller: { select: { id: true, firstName: true, role: true, status: true, joinedAt: true } },
};

function serializeItem(item) {
  if (!item) return null;
  return {
    ...item,
    price: decimalToNumber(item.price),
    seller: item.seller ? publicUser(item.seller) : undefined,
  };
}

async function normalizeItem(prisma, values) {
  const category = await prisma.category.findUnique({ where: { id: values.categoryId } });
  if (!category || (category.appliesTo !== 'BOTH' && category.appliesTo !== values.type)) {
    throw new ApiError(422, 'Choose a valid category for this item type.');
  }

  const priceType = values.type === 'OBJECT' ? 'FIXED' : values.priceType;
  let price = null;
  if (priceType === 'QUOTE') {
    price = null;
  } else {
    price = values.price;
    if (price == null) throw new ApiError(422, 'A price is required unless the item is quote on request.');
  }

  const condition = values.type === 'OBJECT' ? values.condition : null;
  if (values.type === 'OBJECT' && !condition) {
    throw new ApiError(422, 'Choose the condition of the object.');
  }

  return {
    title: values.title,
    description: values.description || '',
    type: values.type,
    categoryId: values.categoryId,
    price,
    priceType,
    condition,
  };
}

function canViewItem(item, user) {
  if (item.seller?.status && item.seller.status !== 'ACTIVE' && user?.role !== 'ADMIN') return false;
  if (item.status !== 'UNAVAILABLE') return true;
  return !!user && (user.role === 'ADMIN' || item.sellerId === user.id);
}

export const listItems = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const { q, category, type, minPrice, maxPrice, sort, page, pageSize } = req.query;
  const where = { status: 'ACTIVE', seller: { status: 'ACTIVE' } };

  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (category) {
    where.category = { OR: [{ slug: category }, { id: category }] };
  }
  if (type) where.type = type;
  if (minPrice != null || maxPrice != null) {
    where.price = {
      ...(minPrice != null ? { gte: minPrice } : {}),
      ...(maxPrice != null ? { lte: maxPrice } : {}),
    };
  }

  const orderBy =
    sort === 'price-asc'
      ? [{ price: 'asc' }, { createdAt: 'desc' }]
      : sort === 'price-desc'
        ? [{ price: 'desc' }, { createdAt: 'desc' }]
        : [{ createdAt: 'desc' }];

  const [items, total] = await Promise.all([
    prisma.item.findMany({
      where,
      include: itemInclude,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.item.count({ where }),
  ]);

  return ok(res, { items: items.map(serializeItem), total, page, pageSize });
});

export const getItem = asyncHandler(async (req, res) => {
  const item = await req.app.locals.prisma.item.findUnique({
    where: { id: req.params.id },
    include: itemInclude,
  });
  if (!item || !canViewItem(item, req.user)) throw new ApiError(404, 'Item not found.');
  return ok(res, { item: serializeItem(item) });
});

export const listSellerItems = asyncHandler(async (req, res) => {
  const items = await req.app.locals.prisma.item.findMany({
    where: { sellerId: req.user.id },
    include: itemInclude,
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, { items: items.map(serializeItem) });
});

export const createItem = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  if (req.user.role !== 'SELLER') throw new ApiError(403, 'Only approved sellers can publish items.');
  const data = await normalizeItem(prisma, req.body);
  const item = await prisma.item.create({
    data: { ...data, sellerId: req.user.id, status: 'ACTIVE', moderatedAt: null },
    include: itemInclude,
  });
  return ok(res, { item: serializeItem(item) }, 201);
});

export const updateItem = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const data = await normalizeItem(prisma, req.body);
  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.params.id} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.params.id } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId !== req.user.id) throw new ApiError(403, 'You can only edit your own items.');
    if (item.moderatedAt) throw new ApiError(409, 'Items made unavailable by moderation cannot be edited.');
    if (item.status === 'SOLD') throw new ApiError(409, 'Sold items can no longer be edited.');
    return tx.item.update({ where: { id: item.id }, data, include: itemInclude });
  });
  return ok(res, { item: serializeItem(updated) });
});

export const setItemStatus = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.params.id} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.params.id } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId !== req.user.id) throw new ApiError(403, 'You can only manage your own items.');
    if (item.status === 'SOLD') throw new ApiError(409, 'Sold items cannot change status.');
    if (item.moderatedAt && req.body.status === 'ACTIVE') {
      throw new ApiError(409, 'This item was made unavailable by moderation.');
    }

    const allowed = { ACTIVE: ['UNAVAILABLE', 'SOLD'], UNAVAILABLE: ['ACTIVE'], SOLD: [] };
    if (!allowed[item.status]?.includes(req.body.status)) {
      throw new ApiError(409, 'This status change is not allowed.');
    }

    return tx.item.update({
      where: { id: item.id },
      data: { status: req.body.status },
      include: itemInclude,
    });
  });
  return ok(res, { item: serializeItem(updated) });
});

export const deleteItem = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.params.id} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.params.id } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId !== req.user.id) throw new ApiError(403, 'You can only delete your own items.');
    if (item.moderatedAt) throw new ApiError(409, 'Moderated items are kept for moderation records.');
    const transactionCount = await tx.transaction.count({ where: { itemId: item.id } });
    if (transactionCount > 0) throw new ApiError(409, 'Items with exchange history cannot be deleted.');
    await tx.item.delete({ where: { id: item.id } });
  });
  return ok(res, { message: 'Item deleted.' });
});

export const listAdminItems = asyncHandler(async (req, res) => {
  const { status, type, q } = req.query;
  const where = {};
  if (status) where.status = status;
  if (type) where.type = type;
  if (q) where.title = { contains: q, mode: 'insensitive' };
  const items = await req.app.locals.prisma.item.findMany({
    where,
    include: itemInclude,
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, { items: items.map(serializeItem) });
});

export const moderateItem = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.params.id} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.params.id } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.status === 'SOLD') throw new ApiError(409, 'Sold items cannot be made unavailable.');

    if (req.body.status === 'ACTIVE') {
      if (!item.moderatedAt) throw new ApiError(409, 'Only moderated items can be restored.');
    } else if (item.moderatedAt) {
      throw new ApiError(409, 'This item is already unavailable due to moderation.');
    }

    return tx.item.update({
      where: { id: item.id },
      data: {
        status: req.body.status,
        moderatedAt: req.body.status === 'ACTIVE' ? null : new Date(),
      },
      include: itemInclude,
    });
  });
  return ok(res, { item: serializeItem(updated) });
});
