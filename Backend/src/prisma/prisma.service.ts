import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    let retries = 10;

    while (retries > 0) {
      try {
        console.log('🔄 Connecting to database...');
        await this.$connect();
        console.log('✅ Connected to database');
        break;
      } catch (error) {
        retries--;
        console.log(`❌ Failed to connect. Retrying... (${retries})`);
        await new Promise((res) => setTimeout(res, 3000));
      }
    }

    if (retries === 0) {
      throw new Error(
        '❌ Could not connect to database after multiple attempts',
      );
    }
  }
}
