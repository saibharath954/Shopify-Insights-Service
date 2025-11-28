// src/services/scheduler.service.ts
import { CronJob } from 'cron';
import { prisma } from '../config/database';
import { ingestionQueue } from '../queues/ingestion.queue';
import { logger } from '../utils/logger';

export class SchedulerService {
  private jobs: CronJob[] = [];

  start(): void {
    // Schedule data sync every 10 minutes
    const syncJob = new CronJob('*/10 * * * *', async () => {
      logger.info('Running scheduled data sync');
      await this.syncAllTenants();
    });

    syncJob.start();
    this.jobs.push(syncJob);

    logger.info('Scheduler service started');
  }

  stop(): void {
    this.jobs.forEach(job => job.stop());
    logger.info('Scheduler service stopped');
  }

  private async syncAllTenants(): Promise<void> {
    try {
      const tenants = await prisma.tenant.findMany({
        where: {
          shopifyShopUrl: { not: null },
          shopifyAccessToken: { not: null },
        },
      });

      for (const tenant of tenants) {
        await ingestionQueue.add('scheduled-sync', {
          tenantId: tenant.id,
          dataType: 'all',
          trigger: 'scheduler',
        });
      }

      logger.info('Scheduled sync completed', {
        tenantCount: tenants.length,
      });
    } catch (error) {
      logger.error('Scheduled sync failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}

export const schedulerService = new SchedulerService();