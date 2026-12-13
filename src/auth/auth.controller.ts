import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { CredentialsDto } from './auth.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post('signup') signup(@Body() body: CredentialsDto) { return this.auth.signup(body.email, body.password); }
  @Post('login') login(@Body() body: CredentialsDto) { return this.auth.login(body.email, body.password); }
}
