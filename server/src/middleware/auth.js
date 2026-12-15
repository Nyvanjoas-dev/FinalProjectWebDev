import { ApiError } from '../lib/http.js';
import { verifyJwt } from '../lib/token.js';

export async function authenticate(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new ApiError(401, 'Authentication is required.');
    }

    const payload = verifyJwt(token);
    const user = await req.app.locals.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        firstName: true,
        email: true,
        role: true,
        status: true,
        joinedAt: true,
        tokenVersion: true,
      },
    });

    if (!user) throw new ApiError(401, 'Your account no longer exists.');
    if ((payload.ver ?? 0) !== user.tokenVersion) {
      throw new ApiError(401, 'Your session is no longer valid. Please sign in again.');
    }
    if (user.status === 'SUSPENDED') {
      throw new ApiError(403, 'This account is suspended.');
    }
    if (user.status === 'BANNED') {
      throw new ApiError(403, 'This account has been permanently banned.');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    next(new ApiError(401, 'Invalid or expired authentication token.'));
  }
}

export async function optionalAuthenticate(req, res, next) {
  if (!req.get('authorization')) return next();
  try {
    const header = req.get('authorization') || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next();
    const payload = verifyJwt(token);
    const user = await req.app.locals.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, firstName: true, email: true, role: true, status: true, joinedAt: true, tokenVersion: true },
    });
    if (user && user.status === 'ACTIVE' && (payload.ver ?? 0) === user.tokenVersion) req.user = user;
  } catch {
    // Public routes remain accessible when an optional token is invalid or expired.
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, 'Authentication is required.'));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
}
