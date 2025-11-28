// src/config/redis.ts
import Redis from 'ioredis';
import { env } from './env';

export const redis = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
});

redis.on('connect', () => {
  console.log('✅ Redis connected successfully');
});

redis.on('error', (error) => {
  console.error('❌ Redis connection failed:', error);
});

export async function connectRedis(): Promise<void> {
  try {
    await redis.ping();
  } catch (error) {
    console.error('❌ Redis ping failed:', error);
    throw error;
  }
}