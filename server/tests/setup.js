import 'dotenv/config';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ||= 'test-only-secret-that-is-long-enough-for-jwt';
process.env.TEST_DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/emfbai_test?schema=public';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.CLIENT_URL ||= 'http://localhost:5173';
