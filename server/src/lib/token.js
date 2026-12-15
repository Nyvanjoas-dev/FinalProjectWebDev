import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signJwt(sub) {
  return jwt.sign({ sub }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: 'emfbai-api',
  });
}

export function verifyJwt(token) {
  const payload = jwt.verify(token, env.JWT_SECRET, { issuer: 'emfbai-api' });
  if (typeof payload.sub !== 'string' || !payload.sub) throw new Error('Token has no subject.');
  return payload;
}
