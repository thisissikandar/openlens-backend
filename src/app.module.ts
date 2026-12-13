import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { PrismaModule } from './database/prisma.module.js';
import { MongoModule } from './database/mongo.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ChainsModule } from './chains/chains.module.js';
import { StrategiesModule } from './strategies/strategies.module.js';
import { ExplainModule } from './explain/explain.module.js';
import { HealthController } from './health.controller.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ObserveModule.forRoot({ appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY', appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET', serviceId: 'optionlens-api' }),
    PrismaModule, MongoModule, AuthModule, ChainsModule, StrategiesModule, ExplainModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
