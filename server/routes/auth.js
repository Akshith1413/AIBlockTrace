import express from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config.js';
import { verifyPassword } from '../lib/crypto.js';
import { asyncHandler, HttpError } from '../lib/http.js';
import { authenticate } from '../middleware/auth.js';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export function authRouter(database) {
  const router = express.Router();

  router.post('/login', asyncHandler(async (req, res) => {
    const credentials = loginSchema.parse(req.body);
    const data = await database.read();
    const user = data.users.find((item) => item.email.toLowerCase() === credentials.email.toLowerCase());
    if (!user || !verifyPassword(credentials.password, user.passwordHash)) {
      throw new HttpError(401, 'Invalid email or password.');
    }

    const publicUser = toPublicUser(user);
    const token = jwt.sign(
      {
        sub: user.id,
        role: user.role,
        org: user.org
      },
      config.jwtSecret,
      { expiresIn: '8h' }
    );

    res.json({ token, user: publicUser });
  }));

  router.get('/me', authenticate(database), asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  }));

  return router;
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    org: user.org
  };
}
