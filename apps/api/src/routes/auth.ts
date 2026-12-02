import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import {
  AuthedRequest,
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signToken,
} from '../middleware/auth.js';
import { getCityConfig } from '../config/city.js';
import { serializeUser } from '../lib/serializers.js';
import { emitNotification } from '../socket.js';
import { getLocalDateStr } from '../lib/date.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again in a few minutes.' },
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include at least one uppercase letter')
    .regex(/[0-9]/, 'Include at least one number'),
  role: z.enum(['PLAYER', 'VENUE_OWNER']).default('PLAYER'),
  college: z.string().trim().max(100).optional(),
  area: z.string().trim().min(2).max(60),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(true),
});

router.post('/register', authLimiter, async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Validation failed',
        issues: parsed.error.issues,
      });
    }

    const { name, email, password, role, college, area } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const city = getCityConfig();
    const areaObj = city.neighbourhoods.find(
      (n) => n.name.toLowerCase() === area.toLowerCase()
    ) || city.neighbourhoods[0];

    const passwordHash = await bcrypt.hash(password, 10);
    const colors = ['#B8F34A', '#FFC247', '#6EE7B7', '#7DD3FC', '#FDA4AF'];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        college: college || null,
        area: areaObj.name,
        lat: areaObj.lat,
        lng: areaObj.lng,
        avatarColor,
        walletBalance: 1500,
        onboardingCompleted: false,
      },
    });

    await emitNotification({
      userId: user.id,
      type: 'WELCOME',
      title: 'Welcome to Pitch Pals!',
      body:
        role === 'VENUE_OWNER'
          ? 'Set up your venue profile to start receiving squad bookings.'
          : 'Complete your sport preferences to unlock matched games near you.',
      link: role === 'VENUE_OWNER' ? '/venue' : '/app',
    });

    const token = signToken({ userId: user.id, role: user.role }, true);
    setAuthCookie(res, token, true);

    return res.status(201).json({
      user: serializeUser(user),
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Failed to create account' });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
    }

    const { email, password, rememberMe } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken({ userId: user.id, role: user.role }, rememberMe);
    setAuthCookie(res, token, rememberMe);

    return res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
});

router.post('/demo', async (req, res) => {
  try {
    const roleChoice = req.body?.role as string;
    const emailMap: Record<string, string> = {
      PLAYER: 'aarav@demo.pitchpals.app',
      PLAYER_2: 'rohan@demo.pitchpals.app',
      VENUE_OWNER: 'owner@demo.pitchpals.app',
    };
    const email = emailMap[roleChoice] || emailMap.PLAYER;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: 'Demo account not found. Please run database seed.' });
    }
    const token = signToken({ userId: user.id, role: user.role }, true);
    setAuthCookie(res, token, true);
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error('Demo login error:', err);
    return res.status(500).json({ error: 'Demo login failed' });
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

router.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  const [unreadNotifications, convParticipants] = await Promise.all([
    prisma.notification.count({ where: { userId: user.id, isRead: false } }),
    prisma.conversationParticipant.findMany({
      where: { userId: user.id },
      select: { unreadCount: true },
    }),
  ]);
  const unreadChat = convParticipants.reduce((sum, p) => sum + p.unreadCount, 0);

  return res.json({
    user: serializeUser(user),
    unreadNotifications,
    unreadChat,
  });
});

const playerOnboardingSchema = z.object({
  sports: z
    .array(
      z.object({
        sport: z.string(),
        level: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Competitive']),
        position: z.string().default('Flex'),
      })
    )
    .min(1, 'Select at least one sport'),
  area: z.string().min(2),
  lat: z.number(),
  lng: z.number(),
  radiusKm: z.number().min(2).max(30),
  availability: z.object({
    weekdays: z.boolean(),
    weekends: z.boolean(),
    slots: z.array(z.string()),
  }),
});

router.post('/onboarding/player', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = playerOnboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid onboarding data' });
  }
  const { sports, area, lat, lng, radiusKm, availability } = parsed.data;
  const updated = await prisma.user.update({
    where: { id: req.userId },
    data: {
      sportsJson: JSON.stringify(sports),
      area,
      lat,
      lng,
      radiusKm,
      availabilityJson: JSON.stringify(availability),
      onboardingCompleted: true,
    },
  });
  return res.json({ user: serializeUser(updated) });
});

const venueOnboardingSchema = z.object({
  venueName: z.string().trim().min(3, 'Venue name is required'),
  sports: z.array(z.string()).min(1, 'Select at least one sport'),
  area: z.string().min(2),
  address: z.string().trim().min(5, 'Address is required'),
  pricePerHour: z.number().min(100).max(10000),
  openHours: z.string().default('06:00 - 23:00'),
  amenities: z.array(z.string()).default(['Floodlights', 'Drinking Water']),
});

router.post('/onboarding/venue', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = venueOnboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid venue data' });
  }
  const data = parsed.data;
  const city = getCityConfig();
  const areaObj =
    city.neighbourhoods.find((n) => n.name.toLowerCase() === data.area.toLowerCase()) ||
    city.neighbourhoods[0];

  const venue = await prisma.venue.create({
    data: {
      ownerId: req.userId!,
      name: data.venueName,
      area: areaObj.name,
      address: data.address,
      lat: areaObj.lat + 0.004,
      lng: areaObj.lng - 0.003,
      sportsJson: JSON.stringify(data.sports),
      pricePerHour: data.pricePerHour,
      peakPricePerHour: Math.round(data.pricePerHour * 1.25),
      amenitiesJson: JSON.stringify(data.amenities),
      openHours: data.openHours,
      description: 'Newly onboarded Pitch Pals partner venue.',
    },
  });

  // Generate 7 days of slots
  const slotTimes = [
    ['06:00', '07:00'],
    ['07:00', '08:00'],
    ['17:00', '18:00'],
    ['18:00', '19:00'],
    ['19:00', '20:00'],
    ['20:00', '21:00'],
    ['21:00', '22:00'],
  ];
  const slotsToCreate = [];
  for (let d = 0; d < 7; d++) {
    const dateStr = getLocalDateStr(d);
    for (const [startTime, endTime] of slotTimes) {
      slotsToCreate.push({
        venueId: venue.id,
        date: dateStr,
        startTime,
        endTime,
      });
    }
  }
  await prisma.venueSlot.createMany({ data: slotsToCreate });

  const user = await prisma.user.update({
    where: { id: req.userId },
    data: { onboardingCompleted: true, area: areaObj.name },
  });

  return res.status(201).json({ user: serializeUser(user), venueId: venue.id });
});

router.post('/forgot-password', authLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }
  const user = await prisma.user.findUnique({ where: { email } });
  let demoResetLink: string | null = null;

  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt },
    });
    demoResetLink = `/reset-password?token=${token}`;
    console.log(`\n[PITCH PALS DEMO RESET LINK] For ${email}: http://localhost:5173${demoResetLink}\n`);
  }

  return res.json({
    message: 'If that email exists, a reset link has been generated (shown below in demo mode).',
    demoResetLink,
  });
});

router.post('/reset-password', async (req, res) => {
  const schema = z.object({
    token: z.string().min(10),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
  }
  const record = await prisma.passwordResetToken.findUnique({
    where: { token: parsed.data.token },
  });
  if (!record || record.used || record.expiresAt < new Date()) {
    return res.status(400).json({ error: 'Reset token is invalid or has expired' });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { used: true } }),
  ]);

  return res.json({ ok: true, message: 'Password reset successfully. You can now sign in.' });
});

router.patch('/me', requireAuth, async (req: AuthedRequest, res) => {
  const body = req.body || {};
  const data: Record<string, unknown> = {};

  if (typeof body.name === 'string' && body.name.trim().length >= 2) data.name = body.name.trim();
  if (typeof body.bio === 'string') data.bio = body.bio.trim().slice(0, 280);
  if (typeof body.college === 'string') data.college = body.college.trim().slice(0, 100);
  if (typeof body.area === 'string') {
    const city = getCityConfig();
    const match = city.neighbourhoods.find((n) => n.name === body.area);
    data.area = body.area;
    if (match && typeof body.lat !== 'number') {
      data.lat = match.lat;
      data.lng = match.lng;
    }
  }
  if (typeof body.lat === 'number' && typeof body.lng === 'number') {
    data.lat = body.lat;
    data.lng = body.lng;
  }
  if (typeof body.radiusKm === 'number') data.radiusKm = Math.max(2, Math.min(30, body.radiusKm));
  if (Array.isArray(body.sports)) data.sportsJson = JSON.stringify(body.sports);
  if (body.availability && typeof body.availability === 'object') {
    data.availabilityJson = JSON.stringify(body.availability);
  }
  if (typeof body.shareLocation === 'boolean') data.shareLocation = body.shareLocation;
  if (typeof body.showOnline === 'boolean') data.showOnline = body.showOnline;
  if (typeof body.notifyGameUpdates === 'boolean') data.notifyGameUpdates = body.notifyGameUpdates;
  if (typeof body.notifyChatMessages === 'boolean') data.notifyChatMessages = body.notifyChatMessages;

  // Mock campus verification using .edu / .ac.in / college domain
  if (typeof body.verifyCollegeEmail === 'string') {
    const ce = body.verifyCollegeEmail.trim().toLowerCase();
    if (!ce.includes('@') || (!ce.endsWith('.edu') && !ce.endsWith('.ac.in') && !ce.endsWith('.edu.in'))) {
      return res.status(400).json({ error: 'Enter a valid campus email ending in .ac.in, .edu.in, or .edu' });
    }
    data.campusVerified = true;
    const current = await prisma.user.findUnique({ where: { id: req.userId } });
    const badges = current ? JSON.parse(current.badgesJson || '[]') : [];
    if (!badges.includes('Campus Verified')) badges.push('Campus Verified');
    data.badgesJson = JSON.stringify(badges);
  }

  const updated = await prisma.user.update({
    where: { id: req.userId },
    data,
  });

  return res.json({ user: serializeUser(updated) });
});

router.delete('/me', requireAuth, async (req: AuthedRequest, res) => {
  await prisma.user.delete({ where: { id: req.userId } });
  clearAuthCookie(res);
  return res.json({ ok: true });
});

export default router;
