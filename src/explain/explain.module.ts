import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ExplainController } from './explain.controller.js';
import { ExplainService } from './explain.service.js';
@Module({ imports: [AuthModule], controllers: [ExplainController], providers: [ExplainService] })
export class ExplainModule {}
