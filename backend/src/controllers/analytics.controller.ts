// src/controllers/analytics.controller.ts
import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/database';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../middleware/errorHandler.middleware';
import { validate } from '../middleware/validation.middleware';
import { logger } from '../utils/logger';

// Validation schemas
const dateRangeSchema = z.object({
  query: z.object({
    start: z.string().optional(),
    end: z.string().optional(),
  }),
});

export const getOverview = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId!;

  const [
    totalCustomers,
    totalOrders,
    revenueResult,
    repeatCustomersCount,
    totalProducts,
  ] = await Promise.all([
    prisma.customer.count({ where: { tenantId } }),
    prisma.order.count({ where: { tenantId } }),
    prisma.order.aggregate({
      where: { tenantId },
      _sum: { totalPrice: true },
    }),
    prisma.customer.count({
      where: { tenantId, ordersCount: { gt: 1 } },
    }),
    prisma.product.count({ where: { tenantId } }),
  ]);

  const totalRevenue = Number(revenueResult._sum.totalPrice || 0);
  const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const customerRepeatRate = totalCustomers > 0 
    ? (repeatCustomersCount / totalCustomers) * 100 
    : 0;

  // Calculate period-over-period changes (last 30 days vs previous 30)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

  const [
    currentPeriodOrders,
    previousPeriodOrders,
    currentPeriodRevenue,
    previousPeriodRevenue,
    currentPeriodCustomers,
    previousPeriodCustomers,
  ] = await Promise.all([
    prisma.order.count({
      where: { 
        tenantId, 
        createdAt: { gte: thirtyDaysAgo } 
      },
    }),
    prisma.order.count({
      where: { 
        tenantId, 
        createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } 
      },
    }),
    prisma.order.aggregate({
      where: { 
        tenantId, 
        createdAt: { gte: thirtyDaysAgo } 
      },
      _sum: { totalPrice: true },
    }),
    prisma.order.aggregate({
      where: { 
        tenantId, 
        createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } 
      },
      _sum: { totalPrice: true },
    }),
    prisma.customer.count({
      where: { 
        tenantId, 
        createdAt: { gte: thirtyDaysAgo } 
      },
    }),
    prisma.customer.count({
      where: { 
        tenantId, 
        createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } 
      },
    }),
  ]);

  const calculateChange = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const ordersChange = calculateChange(currentPeriodOrders, previousPeriodOrders);
  const revenueChange = calculateChange(
    Number(currentPeriodRevenue._sum.totalPrice || 0),
    Number(previousPeriodRevenue._sum.totalPrice || 0)
  );
  const customersChange = calculateChange(currentPeriodCustomers, previousPeriodCustomers);

  res.json({
    metrics: {
      totalCustomers,
      totalOrders,
      totalRevenue,
      averageOrderValue,
      customerRepeatRate,
      totalProducts,
    },
    changes: {
      orders: ordersChange,
      revenue: revenueChange,
      customers: customersChange,
    },
  });
});

export const getOrdersByDate = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId!;
  const { start, end } = req.query;

  let startDate = new Date();
  startDate.setDate(startDate.getDate() - 30); // Default to last 30 days
  let endDate = new Date();

  if (start) {
    startDate = new Date(start as string);
  }
  if (end) {
    endDate = new Date(end as string);
  }

  // Using raw query for date grouping for better performance
  const ordersByDate = await prisma.$queryRaw`
    SELECT 
      DATE(created_at) as date,
      COUNT(*) as orders,
      SUM(total_price) as revenue,
      AVG(total_price) as average_order_value
    FROM orders
    WHERE tenant_id = ${tenantId}
      AND created_at >= ${startDate}
      AND created_at <= ${endDate}
    GROUP BY DATE(created_at)
    ORDER BY date ASC
  `;

  res.json(ordersByDate);
});

export const getTopCustomers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId!;

  const customers = await prisma.customer.findMany({
    where: { tenantId },
    orderBy: { totalSpent: 'desc' },
    take: 5,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      totalSpent: true,
      ordersCount: true,
      createdAt: true,
    },
  });

  // Format response with additional data
  const formatted = await Promise.all(
    customers.map(async (customer) => {
      // Get recent orders for trend calculation
      const recentOrders = await prisma.order.findMany({
        where: {
          tenantId,
          customerId: customer.id,
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
        orderBy: { createdAt: 'asc' },
        select: { totalPrice: true, createdAt: true },
      });

      // Calculate weekly spending trend (simplified)
      const trend = recentOrders.length > 0 
        ? recentOrders.map(order => Number(order.totalPrice))
        : [0, 0, 0, 0]; // Mock data if no recent orders

      return {
        id: customer.id,
        name: `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'Unknown Customer',
        email: customer.email || 'No email',
        totalSpent: Number(customer.totalSpent),
        ordersCount: customer.ordersCount,
        lastOrder: customer.createdAt,
        trend,
      };
    })
  );

  res.json(formatted);
});

export const getProducts = asyncHandler(async (req: AuthRequest, res: Response) => {
  const tenantId = req.tenantId!;

  const products = await prisma.product.findMany({
    where: { tenantId },
    orderBy: { inventoryQuantity: 'desc' },
    take: 10,
    select: {
      id: true,
      title: true,
      vendor: true,
      price: true,
      inventoryQuantity: true,
      imageUrl: true,
      createdAt: true,
    },
  });

  const formatted = products.map(product => ({
    id: product.id,
    title: product.title,
    vendor: product.vendor || 'Unknown Vendor',
    price: Number(product.price),
    inventoryQuantity: product.inventoryQuantity,
    imageUrl: product.imageUrl,
    createdAt: product.createdAt,
  }));

  res.json(formatted);
});

export default {
  getOverview,
  getOrdersByDate: [validate(dateRangeSchema), getOrdersByDate],
  getTopCustomers,
  getProducts,
};