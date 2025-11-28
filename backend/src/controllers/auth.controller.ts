// src/controllers/auth.controller.ts
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { asyncHandler } from '../middleware/errorHandler.middleware';
import { validate } from '../middleware/validation.middleware';
import { logger } from '../utils/logger';

// Validation schemas
const registerSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    shopifyShopUrl: z.string().optional(),
    shopifyAccessToken: z.string().optional(),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, shopifyShopUrl, shopifyAccessToken } = req.body;

  // Check if tenant already exists
  const existingTenant = await prisma.tenant.findUnique({
    where: { email },
  });

  if (existingTenant) {
    res.status(409).json({ error: 'Email already registered' });
    return;
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);

  // Create tenant
  const tenant = await prisma.tenant.create({
    data: {
      name,
      email,
      passwordHash,
      shopifyShopUrl,
      shopifyAccessToken,
    },
  });

  // Generate JWT token
  const token = jwt.sign(
    { tenantId: tenant.id, email: tenant.email },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

  // Log registration
  logger.info('New tenant registered', {
    tenantId: tenant.id,
    email: tenant.email,
  });

  res.status(201).json({
    token,
    tenant: {
      id: tenant.id,
      name: tenant.name,
      email: tenant.email,
      shopifyShopUrl: tenant.shopifyShopUrl,
      createdAt: tenant.createdAt,
      updatedAt: tenant.updatedAt,
    },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Find tenant
  const tenant = await prisma.tenant.findUnique({
    where: { email },
  });

  if (!tenant) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  // Verify password
  const isValid = await bcrypt.compare(password, tenant.passwordHash);

  if (!isValid) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  // Generate JWT token
  const token = jwt.sign(
    { tenantId: tenant.id, email: tenant.email },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

  // Log login
  logger.info('Tenant logged in', {
    tenantId: tenant.id,
    email: tenant.email,
  });

  res.json({
    token,
    tenant: {
      id: tenant.id,
      name: tenant.name,
      email: tenant.email,
      shopifyShopUrl: tenant.shopifyShopUrl,
      createdAt: tenant.createdAt,
      updatedAt: tenant.updatedAt,
    },
  });
});

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const tenantId = (req as any).tenantId;

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      email: true,
      shopifyShopUrl: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!tenant) {
    res.status(404).json({ error: 'Tenant not found' });
    return;
  }

  res.json({ tenant });
});

export default {
  register: [validate(registerSchema), register],
  login: [validate(loginSchema), login],
  getProfile,
};