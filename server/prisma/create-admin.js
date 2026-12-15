import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../src/config/env.js';
import { hashPassword } from '../src/lib/password.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const firstName = process.env.ADMIN_FIRST_NAME?.trim();
const password = process.env.ADMIN_PASSWORD || '';

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('Set ADMIN_EMAIL to a valid email address.');
}
if (!firstName) throw new Error('Set ADMIN_FIRST_NAME.');
if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
  throw new Error('ADMIN_PASSWORD must be between 8 and 72 bytes.');
}

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

try {
  await prisma.category.createMany({
    data: [
      { name: 'Literature', slug: 'literature', appliesTo: 'OBJECT' },
      { name: 'Technology', slug: 'technology', appliesTo: 'OBJECT' },
      { name: 'Services', slug: 'services', appliesTo: 'SERVICE' },
      { name: 'Furniture', slug: 'furniture', appliesTo: 'OBJECT' },
      { name: 'Others', slug: 'others', appliesTo: 'BOTH' },
    ],
    skipDuplicates: true,
  });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== 'ADMIN') throw new Error('An account with this email already exists and is not an administrator.');
    console.log(`Administrator ${email} already exists.`);
  } else {
    await prisma.user.create({
      data: {
        firstName,
        email,
        passwordHash: await hashPassword(password),
        role: 'ADMIN',
        status: 'ACTIVE',
      },
    });
    console.log(`Administrator ${email} created.`);
  }
} finally {
  await prisma.$disconnect();
}
