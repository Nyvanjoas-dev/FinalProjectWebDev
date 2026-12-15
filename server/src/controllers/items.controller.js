import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { decimalToNumber, publicProfile } from '../lib/serialize.js';

const itemInclude = {
  seller: { select: { id: true, firstName: true, role: true, joinedAt: true } },
};

function serializeItem(item) {
  if (!item) return null;
  return {
    ...item,
    price: decimalToNumber(item.price),
    seller: item.seller ? publicProfile(item.seller) : undefined,
  };
}

function normalizeItem(values) {
  const priceType = values.type === 'OBJECT' ? 'FIXED' : values.priceType;
  let price = null;
  if (priceType !== 'QUOTE') {
    price = values.price ?? null;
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

export const listItems = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const { q, category, type, minPrice, maxPrice, sort, page, pageSize } = req.query;
  const where = { status: 'ACTIVE', adminDisabled: false };

  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];
  }
  if (category) where.categoryId = category;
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
  const prisma = req.app.locals.prisma;
  const isAdmin = req.user?.role === 'ADMIN';
  const item = await prisma.item.findFirst({
    where: {
      id: req.params.id,
      ...(isAdmin ? {} : { status: 'ACTIVE', adminDisabled: false }),
    },
    include: itemInclude,
  });
  if (!item) throw new ApiError(404, 'Item not found.');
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
  const item = await req.app.locals.prisma.item.create({
    data: { ...normalizeItem(req.body), sellerId: req.user.id, status: 'ACTIVE', adminDisabled: false },
    include: itemInclude,
  });
  return ok(res, { item: serializeItem(item) }, 201);
});

export const updateItem = asyncHandler(async (req, res) => {
  const data = normalizeItem(req.body);
  const updated = await req.app.locals.prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.params.id} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.params.id } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId !== req.user.id) throw new ApiError(403, 'You can only edit your own items.');
    if (item.adminDisabled) throw new ApiError(409, 'This item is disabled by an administrator.');
    if (item.status === 'SOLD') throw new ApiError(409, 'Sold items can no longer be edited.');
    return tx.item.update({ where: { id: item.id }, data, include: itemInclude });
  });
  return ok(res, { item: serializeItem(updated) });
});

export const setItemStatus = asyncHandler(async (req, res) => {
  const updated = await req.app.locals.prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Item" WHERE id = ${req.params.id} FOR UPDATE`;
    const item = await tx.item.findUnique({ where: { id: req.params.id } });
    if (!item) throw new ApiError(404, 'Item not found.');
    if (item.sellerId !== req.user.id) throw new ApiError(403, 'You can only manage your own items.');
    if (item.adminDisabled) throw new ApiError(409, 'This item is disabled by an administrator.');
    if (item.status === 'SOLD') throw new ApiError(409, 'Sold items cannot change status.');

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
  const item = await req.app.locals.prisma.item.update({
    where: { id: req.params.id },
    data: { adminDisabled: req.body.adminDisabled },
    include: itemInclude,
  });
  return ok(res, { item: serializeItem(item) });
});
