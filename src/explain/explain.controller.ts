import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { ExplainDto } from './explain.dto.js';
import { ExplainService } from './explain.service.js';
@UseGuards(AuthGuard)
@Controller('explain')
export class ExplainController {
  constructor(private readonly explainService: ExplainService) {}
  @Post() async explain(@Body() body: ExplainDto) { return { explanation: await this.explainService.explain(body.legs, body.results) }; }
}
