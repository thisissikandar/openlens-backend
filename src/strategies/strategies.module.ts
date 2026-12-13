import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ChainsModule } from '../chains/chains.module.js';
import { StrategiesController } from './strategies.controller.js';
import { StrategiesService } from './strategies.service.js';
@Module({ imports: [AuthModule, ChainsModule], controllers: [StrategiesController], providers: [StrategiesService] })
export class StrategiesModule {}
