// src/controllers/ingestion.controller.ts
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth.middleware';
import { ingestionQueue } from '../queues/ingestion.queue';
import { asyncHandler } from '../middleware/errorHandler.middleware';
import { validate } from '../middleware/validation.middleware';
import { logger } from '../utils/logger';

// Validation schemas
const triggerIngestionSchema = z.object({
  params: z.object({
    tenantId: z.string().uuid(),
  }),
  body: z.object({
    dataType: z.enum(['customers', 'orders', 'products', 'all']).default('all'),
  }),
});

export const triggerIngestion = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId!;
  const { dataType = 'all' } = req.body;

  // Verify tenant exists and has Shopify credentials
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      shopifyShopUrl: true,
      shopifyAccessToken: true,
    },
  });

  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  if (!tenant.shopifyShopUrl || !tenant.shopifyAccessToken) {
    res.status(400).json({ 
      error: 'Shopify credentials not configured. Please set shopifyShopUrl and shopifyAccessToken.' 
    });
    return;
  }

  // Add ingestion job to queue
  const job = await ingestionQueue.add('manual-ingestion', {
    tenantId,
    dataType,
    trigger: 'manual',
  });

  logger.info('Manual ingestion triggered', {
    jobId: job.id,
    tenantId,
    dataType,
  });

  res.json({
    message: 'Ingestion triggered successfully',
    jobId: job.id,
    dataType,
  });
});

export const getIngestionStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId!;

  // Get recent ingestion jobs for this tenant
  const jobs = await ingestionQueue.getJobs(['completed', 'failed', 'active', 'waiting']);
  const tenantJobs = jobs
    .filter(job => job.data.tenantId === tenantId)
    .slice(0, 10) // Last 10 jobs
    .map(job => ({
      id: job.id,
      dataType: job.data.dataType,
      trigger: job.data.trigger,
      status: await job.getState(),
      progress: job.progress,
      failedReason: job.failedReason,
      timestamp: job.timestamp,
      finishedOn: job.finishedOn,
    }));

  res.json({ jobs: tenantJobs });
});

export default {
  triggerIngestion: [validate(triggerIngestionSchema), triggerIngestion],
  getIngestionStatus,
};