import { BadRequestException, Controller, Get, Param, Post, UploadedFile, UseGuards, UseInterceptors, Body } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthGuard } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { ChainUploadDto } from './chain.dto.js';
import { ChainsService } from './chains.service.js';

@UseGuards(AuthGuard)
@Controller('chains')
export class ChainsController {
  constructor(private readonly chains: ChainsService) {}
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } }))
  upload(@CurrentUser() user: { sub: string }, @Body() body: ChainUploadDto, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Attach the CSV in the file field');
    return this.chains.upload(user.sub, body, file.buffer.toString('utf8'));
  }
  @Get() list(@CurrentUser() user: { sub: string }) { return this.chains.list(user.sub); }
  @Get(':id') get(@CurrentUser() user: { sub: string }, @Param('id') id: string) { return this.chains.get(user.sub, id); }
}
