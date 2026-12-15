import 'dotenv/config';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-only-secret-that-is-long-enough-for-jwt';
process.env.DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/emfbai?schema=public';
process.env.APP_URL ||= 'http://localhost:5173';
process.env.CLIENT_URL ||= 'http://localhost:5173';
