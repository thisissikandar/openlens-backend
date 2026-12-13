import { createHmac, timingSafeEqual } from 'node:crypto';

type Claims = { sub: string; email: string; exp: number };
const encode = (value: object | string) => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value)).toString('base64url');
const signature = (data: string, secret: string) => createHmac('sha256', secret).update(data).digest('base64url');
export function createToken(sub: string, email: string, secret: string): string {
  const header = encode({ alg: 'HS256', typ: 'JWT' }), payload = encode({ sub, email, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 });
  const unsigned = `${header}.${payload}`; return `${unsigned}.${signature(unsigned, secret)}`;
}
export function verifyToken(token: string, secret: string): Claims {
  const [header, payload, supplied] = token.split('.');
  if (!header || !payload || !supplied) throw new Error('Invalid token');
  const expected = signature(`${header}.${payload}`, secret);
  const a = Buffer.from(expected), b = Buffer.from(supplied);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new Error('Invalid token');
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) as Claims;
  if (!claims.sub || claims.exp <= Date.now() / 1000) throw new Error('Expired token');
  return claims;
}
