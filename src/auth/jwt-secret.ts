export function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production' && (!secret || secret.length < 32)) throw new Error('JWT_SECRET must be set to at least 32 characters in production');
  return secret || 'local-development-only-secret-change-me';
}
