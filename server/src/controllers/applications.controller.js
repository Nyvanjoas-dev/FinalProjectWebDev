import { ApiError, asyncHandler, ok } from '../lib/http.js';
import { publicUser } from '../lib/serialize.js';

const applicationInclude = {
  user: { select: { id: true, firstName: true, email: true, role: true, status: true, joinedAt: true } },
  reviewer: { select: { id: true, firstName: true } },
};

export const getMyApplication = asyncHandler(async (req, res) => {
  const application = await req.app.locals.prisma.sellerApplication.findUnique({
    where: { userId: req.user.id },
    include: applicationInclude,
  });
  return ok(res, { application: application ? { ...application, user: publicUser(application.user) } : null });
});

export const submitApplication = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  if (req.user.role === 'ADMIN') throw new ApiError(403, 'Administrators cannot apply as sellers.');
  if (req.user.role === 'SELLER') throw new ApiError(409, 'Your account is already an approved seller.');

  const existing = await prisma.sellerApplication.findUnique({ where: { userId: req.user.id } });
  if (existing?.status === 'PENDING') throw new ApiError(409, 'Your application is already awaiting review.');
  if (existing?.status === 'APPROVED') throw new ApiError(409, 'Your seller application is already approved.');

  const data = { ...req.body, status: 'PENDING', submittedAt: new Date(), reviewedAt: null, reviewedBy: null, reviewNote: '' };
  const application = existing
    ? await prisma.sellerApplication.update({ where: { id: existing.id }, data, include: applicationInclude })
    : await prisma.sellerApplication.create({ data: { ...data, userId: req.user.id }, include: applicationInclude });

  return ok(res, { application: { ...application, user: publicUser(application.user) }, resubmitted: !!existing }, existing ? 200 : 201);
});

export const listApplications = asyncHandler(async (req, res) => {
  const applications = await req.app.locals.prisma.sellerApplication.findMany({
    include: applicationInclude,
    orderBy: { submittedAt: 'desc' },
  });
  return ok(res, {
    applications: applications.map((application) => ({ ...application, user: publicUser(application.user) })),
  });
});

export const reviewApplication = asyncHandler(async (req, res) => {
  const prisma = req.app.locals.prisma;
  const updated = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "SellerApplication" WHERE id = ${req.params.id} FOR UPDATE`;
    const application = await tx.sellerApplication.findUnique({ where: { id: req.params.id } });
    if (!application) throw new ApiError(404, 'Application not found.');
    if (application.status !== 'PENDING') throw new ApiError(409, 'This application has already been reviewed.');

    const applicant = await tx.user.findUnique({ where: { id: application.userId } });
    if (req.body.decision === 'APPROVED' && applicant?.status !== 'ACTIVE') {
      throw new ApiError(409, 'An inactive account cannot be approved as a seller.');
    }

    const result = await tx.sellerApplication.update({
      where: { id: application.id },
      data: {
        status: req.body.decision,
        reviewedAt: new Date(),
        reviewedBy: req.user.id,
        reviewNote: req.body.note || '',
      },
      include: applicationInclude,
    });
    if (req.body.decision === 'APPROVED') {
      await tx.user.update({ where: { id: application.userId }, data: { role: 'SELLER' } });
    }
    return result;
  });

  return ok(res, { application: { ...updated, user: publicUser(updated.user) } });
});
