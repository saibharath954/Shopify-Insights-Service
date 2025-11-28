// src/controllers/webhook.controller.ts
import { Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../config/database';
import { ingestionQueue } from '../queues/ingestion.queue';
import { asyncHandler } from '../middleware/errorHandler.middleware';
import { validate } from '../middleware/validation.middleware';
import { logger } from '../utils/logger';

const SHOPIFY_WEBHOOK_SECRET = process.env.SHOPIFY_WEBHOOK_SECRET!;

export const handleWebhook = asyncHandler(async (req: Request, res: Response) => {
  // Verify HMAC
  const hmac = req.headers['x-shopify-hmac-sha256'] as string;
  const topic = req.headers['x-shopify-topic'] as string;
  const shopDomain = req.headers['x-shopify-shop-domain'] as string;
  
  if (!hmac || !topic || !shopDomain) {
    res.status(400).json({ error: 'Missing required Shopify headers' });
    return;
  }

  // Verify HMAC
  const body = JSON.stringify(req.body);
  const hash = crypto
    .createHmac('sha256', SHOPIFY_WEBHOOK_SECRET)
    .update(body, 'utf8')
    .digest('base64');

  if (hash !== hmac) {
    logger.warn('Invalid webhook HMAC', { shopDomain, topic });
    res.status(401).json({ error: 'Invalid HMAC' });
    return;
  }

  // Find tenant by shop domain
  const tenant = await prisma.tenant.findFirst({
    where: { 
      shopifyShopUrl: {
        contains: shopDomain,
      },
    },
  });

  if (!tenant) {
    logger.warn('Tenant not found for webhook', { shopDomain, topic });
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  // Log webhook event
  await prisma.event.create({
    data: {
      tenantId: tenant.id,
      type: topic,
      source: 'webhook',
      data: req.body,
    },
  });

  // Queue appropriate ingestion job based on topic
  let dataType: 'customers' | 'orders' | 'products' | 'all' = 'all';
  
  if (topic.includes('customers')) {
    dataType = 'customers';
  } else if (topic.includes('orders')) {
    dataType = 'orders';
  } else if (topic.includes('products')) {
    dataType = 'products';
  }

  const job = await ingestionQueue.add('webhook-ingestion', {
    tenantId: tenant.id,
    dataType,
    trigger: 'webhook',
    payload: req.body,
  });

  logger.info('Webhook processed successfully', {
    jobId: job.id,
    tenantId: tenant.id,
    topic,
    shopDomain,
  });

  res.status(200).json({ 
    received: true,
    jobId: job.id,
  });
});

export const getWebhookEvents = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId!;
  const { limit = 50 } = req.query;

  const events = await prisma.event.findMany({
    where: { tenantId },
    orderBy: { processedAt: 'desc' },
    take: Number(limit),
    select: {
      id: true,
      type: true,
      source: true,
      processedAt: true,
    },
  });

  res.json({ events });
});

export default {
  handleWebhook,
  getWebhookEvents,
};