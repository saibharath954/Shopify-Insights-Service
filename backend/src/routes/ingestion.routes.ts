// src/routes/ingestion.routes.ts
import { Router } from 'express';
import ingestionController from '../controllers/ingestion.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/trigger', ingestionController.triggerIngestion);
router.get('/status', ingestionController.getIngestionStatus);

export default router;