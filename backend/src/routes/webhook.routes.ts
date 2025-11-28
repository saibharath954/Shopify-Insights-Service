// src/routes/webhook.routes.ts
import { Router } from 'express';
import webhookController from '../controllers/webhook.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.post('/shopify', webhookController.handleWebhook);
router.get('/events', authenticate, webhookController.getWebhookEvents);

export default router;