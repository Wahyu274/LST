import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getPrismaClient(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required. Set it to a PostgreSQL connection URL in the server environment.');
  }

  if (!/^postgres(?:ql)?:\/\//i.test(databaseUrl)) {
    throw new Error('DATABASE_URL must start with postgresql:// or postgres://. Check the server environment configuration.');
  }

  let dbUrl: URL;
  try {
    dbUrl = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  if (!dbUrl.hostname) {
    throw new Error('DATABASE_URL must include a PostgreSQL server hostname.');
  }

  process.env.DATABASE_URL = databaseUrl;

  // Supabase Transaction Pooler (PgBouncer, port 6543) does not support prepared statements.
  if (dbUrl.port === '6543' && dbUrl.searchParams.get('pgbouncer') !== 'true') {
    dbUrl.searchParams.set('pgbouncer', 'true');
    process.env.DATABASE_URL = dbUrl.toString();
  }

  const prisma =
    globalForPrisma.prisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });

  if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
  return prisma;
}

export const prisma = new Proxy(Object.create(null) as PrismaClient, {
  get(_target, property) {
    const client = getPrismaClient();
    const value = Reflect.get(client, property, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
}) as PrismaClient;


