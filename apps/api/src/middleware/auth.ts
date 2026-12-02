import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

export const COOKIE_NAME = 'pitchpals_token';

export function getJwtSecret(): string {
  return process.env.JWT_SECRET || 'pitch-pals-demo-secret-key-2026';
}

export interface AuthPayload {
  userId: string;
  role: string;
}

export interface AuthedRequest extends Request {
  userId?: string;
  userRole?: string;
}

export function signToken(payload: AuthPayload, rememberMe = true): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: rememberMe ? '7d' : '12h',
  });
}

export function verifyToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as AuthPayload;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: Response, token: string, rememberMe = true): void {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: rememberMe ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
  });
}

export async function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      req.userId = payload.userId;
      req.userRole = payload.role;
    }
  }
  next();
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const payload = verifyToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { id: true, role: true },
  });
  if (!user) {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'Account not found' });
  }
  req.userId = user.id;
  req.userRole = user.role;
  next();
}

export function requireRole(role: 'PLAYER' | 'VENUE_OWNER') {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (req.userRole !== role) {
      return res.status(403).json({ error: `Access restricted to ${role.toLowerCase()} accounts` });
    }
    next();
  };
}
