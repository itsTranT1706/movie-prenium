import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

/** Provided once, by the global PrismaModule. The adapter owns its connection pool and closes it on disconnect. */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.get<string>('database.url'),
        max: config.get<number>('database.maxConnections'),
        idleTimeoutMillis: config.get<number>('database.idleTimeout'),
        connectionTimeoutMillis: config.get<number>('database.connectionTimeout'),
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
