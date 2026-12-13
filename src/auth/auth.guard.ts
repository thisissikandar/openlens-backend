import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { verifyToken } from './token.js';
import { jwtSecret } from './jwt-secret.js';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization as string | undefined;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
    try { request.user = verifyToken(token, jwtSecret()); return true; }
    catch { throw new UnauthorizedException('A valid bearer token is required'); }
  }
}
