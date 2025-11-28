// src/routes/analytics.routes.ts
import { Router } from 'express';
import analyticsController from '../controllers/analytics.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/overview', analyticsController.getOverview);
router.get('/orders-by-date', analyticsController.getOrdersByDate);
router.get('/top-customers', analyticsController.getTopCustomers);
router.get('/products', analyticsController.getProducts);

export default router;