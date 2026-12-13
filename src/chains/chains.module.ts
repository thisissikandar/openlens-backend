import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ChainsController } from './chains.controller.js';
import { ChainsService } from './chains.service.js';
@Module({ imports: [AuthModule], controllers: [ChainsController], providers: [ChainsService], exports: [ChainsService] })
export class ChainsModule {}
