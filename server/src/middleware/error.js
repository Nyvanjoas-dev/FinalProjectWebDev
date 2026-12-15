import { Prisma } from '../../generated/prisma/client.js';
import { ZodError } from 'zod';
import { ApiError } from '../lib/http.js';

export function notFound(req, res, next) {
  next(new ApiError(404, 'Route not found.'));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ ok: false, error: 'Request body is too large.' });
  }

  if (error instanceof ZodError) {
    return res.status(422).json({
      ok: false,
      error: 'Validation failed.',
      details: error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return res.status(409).json({ ok: false, error: 'A record with these details already exists.' });
    }
    if (error.code === 'P2025') {
      return res.status(404).json({ ok: false, error: 'Record not found.' });
    }
  }

  if (error instanceof ApiError) {
    return res.status(error.status).json({
      ok: false,
      error: error.message,
      ...(error.details ? { details: error.details } : {}),
    });
  }

  console.error('[EMFBAI] Unhandled error:', error);
  return res.status(500).json({ ok: false, error: 'Internal server error.' });
}
