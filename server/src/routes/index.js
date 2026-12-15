import { Router } from 'express';
import { authenticate, optionalAuthenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../lib/http.js';
import { validate } from '../middleware/validate.js';
import * as auth from '../controllers/auth.controller.js';
import * as items from '../controllers/items.controller.js';
import * as conversations from '../controllers/conversations.controller.js';
import * as offers from '../controllers/offers.controller.js';
import * as applications from '../controllers/applications.controller.js';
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
router.get('/auth/me', authenticate, auth.me);

router.get('/items', validate(schemas.itemQuerySchema, 'query'), items.listItems);
router.get('/items/:id', optionalAuthenticate, items.getItem);

router.get('/conversations', authenticate, participant, conversations.listConversations);
router.post('/conversations', authenticate, participant, validate(schemas.conversationSchema), conversations.getOrCreateConversation);
router.get('/conversations/:id', authenticate, participant, conversations.getConversation);
router.post('/conversations/:id/messages', authenticate, participant, validate(schemas.messageSchema), conversations.sendMessage);

router.post('/offers', authenticate, requireRole('BUYER'), validate(schemas.offerSchema), offers.createOffer);
router.post('/offers/:id/respond', authenticate, requireRole('SELLER'), validate(schemas.offerResponseSchema), offers.respondToOffer);

router.get('/seller/items', authenticate, requireRole('SELLER'), items.listSellerItems);
router.post('/seller/items', authenticate, requireRole('SELLER'), validate(schemas.itemSchema), items.createItem);
router.patch('/seller/items/:id', authenticate, requireRole('SELLER'), validate(schemas.itemSchema), items.updateItem);
router.patch('/seller/items/:id/status', authenticate, requireRole('SELLER'), validate(schemas.itemStatusSchema), items.setItemStatus);

router.get('/seller-application/me', authenticate, applications.getMyApplication);
router.post('/seller-applications', authenticate, validate(schemas.sellerApplicationSchema), applications.submitApplication);

router.get('/admin/users', authenticate, requireRole('ADMIN'), admin.listUsers);
router.patch('/admin/users/:id/status', authenticate, requireRole('ADMIN'), validate(schemas.userStatusSchema), admin.setUserStatus);
router.get('/admin/items', authenticate, requireRole('ADMIN'), validate(schemas.adminItemQuerySchema, 'query'), items.listAdminItems);
router.patch('/admin/items/:id/status', authenticate, requireRole('ADMIN'), validate(schemas.moderationStatusSchema), items.moderateItem);
router.get('/admin/seller-applications', authenticate, requireRole('ADMIN'), applications.listApplications);
router.post('/admin/seller-applications/:id/review', authenticate, requireRole('ADMIN'), validate(schemas.applicationReviewSchema), applications.reviewApplication);

export default router;
