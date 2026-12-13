import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();
const email = (process.env.DEMO_EMAIL || 'demo@optionlens.local').toLowerCase();
const password = process.env.DEMO_PASSWORD || 'OptionLensDemo123!';
try {
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash: await hash(password, 12) },
  });
} finally {
  await prisma.$disconnect();
}
