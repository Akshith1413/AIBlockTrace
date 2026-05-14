import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../lib/http.js';

export function authenticate(database) {
  return async (req, res, next) => {
    try {
      const header = req.headers.authorization;
      if (!header?.startsWith('Bearer ')) {
        throw new HttpError(401, 'Missing bearer token.');
      }

      const token = header.slice('Bearer '.length);
      const decoded = jwt.verify(token, config.jwtSecret);
      const data = await database.read();
      const user = data.users.find((item) => item.id === decoded.sub);
      if (!user) {
        throw new HttpError(401, 'User no longer exists.');
      }

      req.user = {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        org: user.org
      };
      next();
    } catch (error) {
      if (error instanceof HttpError) {
        next(error);
      } else {
        next(new HttpError(401, 'Invalid or expired token.'));
      }
    }
  };
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new HttpError(403, 'You do not have permission for this workflow.'));
      return;
    }
    next();
  };
}
