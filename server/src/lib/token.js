import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signJwt(payload) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: 'emfbai-api',
  });
}

export function verifyJwt(token) {
  return jwt.verify(token, env.JWT_SECRET, { issuer: 'emfbai-api' });
}

export function createResetToken() {
  const token = randomBytes(32).toString('hex');
  return { token, tokenHash: hashResetToken(token) };
}

export function hashResetToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
