import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { AnalyzeStrategyDto, SaveStrategyDto } from './strategy.dto.js';
import { StrategiesService } from './strategies.service.js';

@UseGuards(AuthGuard)
@Controller('strategies')
export class StrategiesController {
  constructor(private readonly strategies: StrategiesService) {}
  @Get() list(@CurrentUser() user: { sub: string }) { return this.strategies.list(user.sub); }
  @Get(':id') get(@CurrentUser() user: { sub: string }, @Param('id') id: string) { return this.strategies.get(user.sub, id); }
  @Post() save(@CurrentUser() user: { sub: string }, @Body() body: SaveStrategyDto) { return this.strategies.save(user.sub, body); }
  @Delete(':id') remove(@CurrentUser() user: { sub: string }, @Param('id') id: string) { return this.strategies.remove(user.sub, id); }
  @Post('analyze') analyze(@CurrentUser() user: { sub: string }, @Body() body: AnalyzeStrategyDto) { return this.strategies.analyze(user.sub, body); }
}
