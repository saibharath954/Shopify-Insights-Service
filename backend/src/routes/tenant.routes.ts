// src/routes/tenant.routes.ts
import { Router } from 'express';
import tenantController from '../controllers/tenant.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.put('/credentials', tenantController.updateShopifyCredentials);
router.get('/stats', tenantController.getTenantStats);

export default router;