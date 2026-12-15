import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../lib/http.js';
import { validate } from '../middleware/validate.js';
import * as auth from '../controllers/auth.controller.js';
import * as items from '../controllers/items.controller.js';
import * as conversations from '../controllers/conversations.controller.js';
import * as offers from '../controllers/offers.controller.js';
import * as transactions from '../controllers/transactions.controller.js';
import * as users from '../controllers/users.controller.js';
import * as applications from '../controllers/applications.controller.js';
import * as reports from '../controllers/reports.controller.js';
import * as support from '../controllers/support.controller.js';
import * as admin from '../controllers/admin.controller.js';
import * as schemas from '../schemas/index.js';

const router = Router();
const participant = requireRole('BUYER', 'SELLER');

router.get('/health', asyncHandler(async (req, res) => {
  await req.app.locals.prisma.$queryRaw`SELECT 1`;
  res.json({ ok: true, status: 'healthy' });
}));

router.post('/auth/register', validate(schemas.registerSchema), auth.register);
router.post('/auth/login', validate(schemas.loginSchema), auth.login);
router.post('/auth/forgot-password', validate(schemas.forgotPasswordSchema), auth.forgotPassword);
router.post('/auth/reset-password', validate(schemas.resetPasswordSchema), auth.resetPassword);
router.get('/auth/me', authenticate, auth.me);
router.post('/auth/logout', authenticate, auth.logout);

router.get('/categories', admin.listCategories);
router.get('/items', validate(schemas.itemQuerySchema, 'query'), items.listItems);
router.get('/items/:id', optionalAuthenticate, items.getItem);
router.get('/users/:userId', users.getPublicProfile);
router.get('/users/:userId/reviews', transactions.listUserReviews);

router.get('/conversations', authenticate, participant, conversations.listConversations);
router.post('/conversations', authenticate, participant, validate(schemas.conversationSchema), conversations.getOrCreateConversation);
router.get('/conversations/:id', authenticate, participant, conversations.getConversation);
router.post('/conversations/:id/messages', authenticate, participant, validate(schemas.messageSchema), conversations.sendMessage);
router.post('/conversations/:id/read', authenticate, participant, conversations.markConversationRead);

router.post('/offers', authenticate, participant, validate(schemas.offerSchema), offers.createOffer);
router.post('/offers/:id/respond', authenticate, participant, validate(schemas.offerResponseSchema), offers.respondToOffer);
router.post('/transactions/:id/complete', authenticate, participant, transactions.completeTransaction);
router.post('/transactions/:id/dispute', authenticate, participant, validate(schemas.disputeSchema), transactions.disputeTransaction);
router.post('/reviews', authenticate, participant, validate(schemas.reviewSchema), transactions.addReview);

router.get('/seller/items', authenticate, requireRole('SELLER'), items.listSellerItems);
router.post('/seller/items', authenticate, requireRole('SELLER'), validate(schemas.itemSchema), items.createItem);
router.patch('/seller/items/:id', authenticate, requireRole('SELLER'), validate(schemas.itemSchema), items.updateItem);
router.patch('/seller/items/:id/status', authenticate, requireRole('SELLER'), validate(schemas.itemStatusSchema), items.setItemStatus);
router.delete('/seller/items/:id', authenticate, requireRole('SELLER'), items.deleteItem);

router.get('/seller-application/me', authenticate, applications.getMyApplication);
router.post('/seller-applications', authenticate, validate(schemas.sellerApplicationSchema), applications.submitApplication);

router.get('/reports', authenticate, participant, reports.listMyReports);
router.post('/reports', authenticate, participant, validate(schemas.reportSchema), reports.submitReport);
router.get('/support', authenticate, participant, support.listMySupportMessages);
router.post('/support', authenticate, participant, validate(schemas.supportSchema), support.submitSupportMessage);

router.get('/admin/stats', authenticate, requireRole('ADMIN'), admin.getStats);
router.get('/admin/users', authenticate, requireRole('ADMIN'), admin.listUsers);
router.patch('/admin/users/:id/status', authenticate, requireRole('ADMIN'), validate(schemas.userStatusSchema), admin.setUserStatus);
router.get('/admin/items', authenticate, requireRole('ADMIN'), validate(schemas.adminItemQuerySchema, 'query'), items.listAdminItems);
router.patch('/admin/items/:id/status', authenticate, requireRole('ADMIN'), validate(schemas.moderationStatusSchema), items.moderateItem);
router.post('/admin/categories', authenticate, requireRole('ADMIN'), validate(schemas.categorySchema), admin.createCategory);
router.patch('/admin/categories/:id', authenticate, requireRole('ADMIN'), validate(schemas.categoryUpdateSchema), admin.updateCategory);
router.delete('/admin/categories/:id', authenticate, requireRole('ADMIN'), admin.deleteCategory);
router.get('/admin/seller-applications', authenticate, requireRole('ADMIN'), applications.listApplications);
router.post('/admin/seller-applications/:id/review', authenticate, requireRole('ADMIN'), validate(schemas.applicationReviewSchema), applications.reviewApplication);
router.get('/admin/reports', authenticate, requireRole('ADMIN'), validate(schemas.reportStatusQuerySchema, 'query'), reports.listReports);
router.post('/admin/reports/:id/resolve', authenticate, requireRole('ADMIN'), validate(schemas.reportResolutionSchema), reports.resolveReport);
router.get('/admin/support', authenticate, requireRole('ADMIN'), validate(schemas.supportStatusQuerySchema, 'query'), support.listSupportMessages);
router.post('/admin/support/:id/reply', authenticate, requireRole('ADMIN'), validate(schemas.supportReplySchema), support.replyToSupportMessage);
router.post('/admin/support/:id/close', authenticate, requireRole('ADMIN'), support.closeSupportMessage);

export default router;
