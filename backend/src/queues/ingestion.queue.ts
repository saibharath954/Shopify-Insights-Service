// src/queues/ingestion.queue.ts
import { Queue, Worker, Job } from 'bullmq';
import { redis } from '../config/redis';
import { prisma } from '../config/database';
import { ShopifyService } from '../services/shopify.service';
import { logger } from '../utils/logger';

export interface IngestionJobData {
  tenantId: string;
  dataType: 'customers' | 'orders' | 'products' | 'all';
  trigger: 'manual' | 'webhook' | 'scheduler';
  payload?: any;
}

export const ingestionQueue = new Queue<IngestionJobData>('shopify-ingestion', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 100, // Keep last 100 completed jobs
    removeOnFail: 1000, // Keep last 1000 failed jobs
  },
});

export const ingestionWorker = new Worker<IngestionJobData>(
  'shopify-ingestion',
  async (job: Job<IngestionJobData>) => {
    const { tenantId, dataType, trigger, payload } = job.data;
    
    logger.info('Processing ingestion job', {
      jobId: job.id,
      tenantId,
      dataType,
      trigger,
    });

    // Get tenant credentials
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant || !tenant.shopifyShopUrl || !tenant.shopifyAccessToken) {
      throw new Error(`Invalid tenant credentials for tenant: ${tenantId}`);
    }

    const shopify = new ShopifyService(tenant.shopifyShopUrl, tenant.shopifyAccessToken);

    try {
      switch (dataType) {
        case 'customers':
          await ingestCustomers(tenantId, shopify);
          break;
        case 'orders':
          await ingestOrders(tenantId, shopify);
          break;
        case 'products':
          await ingestProducts(tenantId, shopify);
          break;
        case 'all':
          await Promise.all([
            ingestCustomers(tenantId, shopify),
            ingestOrders(tenantId, shopify),
            ingestProducts(tenantId, shopify),
          ]);
          break;
      }

      logger.info('Ingestion job completed successfully', {
        jobId: job.id,
        tenantId,
        dataType,
      });
    } catch (error) {
      logger.error('Ingestion job failed', {
        jobId: job.id,
        tenantId,
        dataType,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  },
  { connection: redis }
);

// Worker event listeners
ingestionWorker.on('completed', (job) => {
  logger.info('Ingestion job completed', { jobId: job.id });
});

ingestionWorker.on('failed', (job, error) => {
  logger.error('Ingestion job failed', {
    jobId: job?.id,
    error: error.message,
  });
});

// Ingestion functions
async function ingestCustomers(tenantId: string, shopify: ShopifyService): Promise<void> {
  const customers = await shopify.getAllCustomers();
  
  for (const customer of customers) {
    await prisma.customer.upsert({
      where: {
        tenantId_shopifyCustomerId: {
          tenantId,
          shopifyCustomerId: customer.id.toString(),
        },
      },
      update: {
        firstName: customer.first_name,
        lastName: customer.last_name,
        email: customer.email,
        phone: customer.phone,
        totalSpent: parseFloat(customer.total_spent || '0'),
        ordersCount: customer.orders_count || 0,
        updatedAt: new Date(customer.updated_at),
      },
      create: {
        tenantId,
        shopifyCustomerId: customer.id.toString(),
        firstName: customer.first_name,
        lastName: customer.last_name,
        email: customer.email,
        phone: customer.phone,
        totalSpent: parseFloat(customer.total_spent || '0'),
        ordersCount: customer.orders_count || 0,
        createdAt: new Date(customer.created_at),
        updatedAt: new Date(customer.updated_at),
      },
    });
  }

  logger.info('Customers ingestion completed', {
    tenantId,
    count: customers.length,
  });
}

async function ingestOrders(tenantId: string, shopify: ShopifyService): Promise<void> {
  const orders = await shopify.getAllOrders();
  
  for (const order of orders) {
    // Find or create customer
    let customerId: string | undefined;
    if (order.customer) {
      const customer = await prisma.customer.upsert({
        where: {
          tenantId_shopifyCustomerId: {
            tenantId,
            shopifyCustomerId: order.customer.id.toString(),
          },
        },
        update: {
          firstName: order.customer.first_name,
          lastName: order.customer.last_name,
          email: order.customer.email,
          updatedAt: new Date(),
        },
        create: {
          tenantId,
          shopifyCustomerId: order.customer.id.toString(),
          firstName: order.customer.first_name,
          lastName: order.customer.last_name,
          email: order.customer.email,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });
      customerId = customer.id;
    }

    // Create/update order
    const dbOrder = await prisma.order.upsert({
      where: {
        tenantId_shopifyOrderId: {
          tenantId,
          shopifyOrderId: order.id.toString(),
        },
      },
      update: {
        customerId,
        orderNumber: order.order_number?.toString(),
        totalPrice: parseFloat(order.total_price),
        currency: order.currency,
        financialStatus: order.financial_status,
        fulfillmentStatus: order.fulfillment_status,
        updatedAt: new Date(order.updated_at),
      },
      create: {
        tenantId,
        shopifyOrderId: order.id.toString(),
        customerId,
        orderNumber: order.order_number?.toString(),
        totalPrice: parseFloat(order.total_price),
        currency: order.currency,
        financialStatus: order.financial_status,
        fulfillmentStatus: order.fulfillment_status,
        createdAt: new Date(order.created_at),
        updatedAt: new Date(order.updated_at),
      },
    });

    // Create/update order items
    for (const item of order.line_items) {
      await prisma.orderItem.upsert({
        where: {
          tenantId_orderId_shopifyProductId: {
            tenantId,
            orderId: dbOrder.id,
            shopifyProductId: item.product_id.toString(),
          },
        },
        update: {
          title: item.title,
          quantity: item.quantity,
          price: parseFloat(item.price),
          sku: item.sku,
        },
        create: {
          tenantId,
          orderId: dbOrder.id,
          shopifyProductId: item.product_id.toString(),
          shopifyVariantId: item.variant_id?.toString(),
          title: item.title,
          quantity: item.quantity,
          price: parseFloat(item.price),
          sku: item.sku,
        },
      });
    }
  }

  logger.info('Orders ingestion completed', {
    tenantId,
    count: orders.length,
  });
}

async function ingestProducts(tenantId: string, shopify: ShopifyService): Promise<void> {
  const products = await shopify.getAllProducts();
  
  for (const product of products) {
    const variant = product.variants[0];
    const image = product.images[0];

    await prisma.product.upsert({
      where: {
        tenantId_shopifyProductId: {
          tenantId,
          shopifyProductId: product.id.toString(),
        },
      },
      update: {
        title: product.title,
        description: product.body_html,
        vendor: product.vendor,
        productType: product.product_type,
        handle: product.handle,
        status: product.status,
        price: parseFloat(variant.price),
        compareAtPrice: variant.compare_at_price ? parseFloat(variant.compare_at_price) : null,
        inventoryQuantity: variant.inventory_quantity,
        imageUrl: image?.src,
        updatedAt: new Date(product.updated_at),
      },
      create: {
        tenantId,
        shopifyProductId: product.id.toString(),
        title: product.title,
        description: product.body_html,
        vendor: product.vendor,
        productType: product.product_type,
        handle: product.handle,
        status: product.status,
        price: parseFloat(variant.price),
        compareAtPrice: variant.compare_at_price ? parseFloat(variant.compare_at_price) : null,
        inventoryQuantity: variant.inventory_quantity,
        imageUrl: image?.src,
        createdAt: new Date(product.created_at),
        updatedAt: new Date(product.updated_at),
      },
    });
  }

  logger.info('Products ingestion completed', {
    tenantId,
    count: products.length,
  });
}