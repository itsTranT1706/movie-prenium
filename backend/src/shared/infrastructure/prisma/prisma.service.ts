import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private static pool: Pool;

  // Explicitly define properties to help TS in some environments
  public get watchHistory() {
    return (this as any).watchHistory;
  }

  public get notification() {
    return (this as any).notification;
  }

  constructor(configService: ConfigService) {
    let pool = PrismaService.pool;
    if (!pool) {
      pool = new Pool({
        connectionString: configService.get<string>('database.url'),
        max: configService.get<number>('database.maxConnections'),
        idleTimeoutMillis: configService.get<number>('database.idleTimeout'),
        connectionTimeoutMillis: configService.get<number>(
          'database.connectionTimeout',
        ),
      });
      PrismaService.pool = pool;
    }

    super({
      adapter: new PrismaPg(pool),
    });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
    if (PrismaService.pool) {
      await PrismaService.pool.end();
    }
  }
}
