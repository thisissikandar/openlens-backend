import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { PrismaService } from '../database/prisma.service.js';
import { createToken } from './token.js';
import { jwtSecret } from './jwt-secret.js';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}
  async signup(emailInput: string, password: string) {
    const email = emailInput.toLowerCase().trim();
    if (await this.prisma.user.findUnique({ where: { email } })) throw new ConflictException('Email is already registered');
    const user = await this.prisma.user.create({ data: { email, passwordHash: await hash(password, 12) } });
    return this.session(user.id, user.email);
  }
  async login(emailInput: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email: emailInput.toLowerCase().trim() } });
    if (!user || !await compare(password, user.passwordHash)) throw new UnauthorizedException('Email or password is incorrect');
    return this.session(user.id, user.email);
  }
  private session(id: string, email: string) {
    return { accessToken: createToken(id, email, jwtSecret()), tokenType: 'Bearer', user: { id, email } };
  }
}
