import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { serializeUser } from '../lib/serializers.js';
import { emitNotification } from '../socket.js';
import { safeJsonParse } from '../lib/geo.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const [heldParticipations, transactions, bookings] = await Promise.all([
    prisma.gameParticipant.findMany({
      where: { userId: user.id, status: 'JOINED', paymentStatus: 'HELD' },
      include: {
        game: {
          select: {
            id: true,
            title: true,
            sport: true,
            date: true,
            startTime: true,
            costPerHead: true,
            status: true,
            venue: { select: { name: true } },
          },
        },
      },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.booking.findMany({
      where: { userId: user.id },
      include: { venue: { select: { id: true, name: true, area: true } } },
      orderBy: { createdAt: 'desc' },
      take: 15,
    }),
  ]);

  const heldAmount = heldParticipations.reduce((s, p) => s + p.game.costPerHead, 0);

  return res.json({
    walletBalance: user.walletBalance,
    isPremium: user.isPremium,
    heldAmount,
    heldGames: heldParticipations.map((p) => p.game),
    transactions,
    bookings,
  });
});

router.post('/topup', requireAuth, async (req: AuthedRequest, res) => {
  const schema = z.object({
    amount: z.number().int().min(50, 'Minimum top-up is ₹50').max(10000, 'Maximum ₹10,000'),
    method: z.enum(['UPI', 'CARD']).default('UPI'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid top-up amount' });
  }
  const { amount, method } = parsed.data;

  const [updated] = await prisma.$transaction([
    prisma.user.update({
      where: { id: req.userId },
      data: { walletBalance: { increment: amount } },
    }),
    prisma.transaction.create({
      data: {
        userId: req.userId!,
        type: 'TOPUP',
        amount,
        description: `Wallet top-up via ${method} (demo)`,
      },
    }),
  ]);

  return res.json({ walletBalance: updated.walletBalance, user: serializeUser(updated) });
});

router.post('/premium', requireAuth, async (req: AuthedRequest, res) => {
  const paymentMethod = String(req.body?.paymentMethod || 'UPI');
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.isPremium) {
    return res.status(400).json({ error: 'You already have Pitch Pals Pro!' });
  }

  const price = 49;
  if (paymentMethod === 'WALLET' && user.walletBalance < price) {
    return res.status(400).json({ error: 'Insufficient wallet balance for ₹49/mo plan' });
  }

  const badges = safeJsonParse<string[]>(user.badgesJson, []);
  if (!badges.includes('Pro Member')) badges.push('Pro Member');

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      isPremium: true,
      walletBalance: paymentMethod === 'WALLET' ? { decrement: price } : undefined,
      badgesJson: JSON.stringify(badges),
    },
  });

  await prisma.transaction.create({
    data: {
      userId: user.id,
      type: 'PREMIUM',
      amount: price,
      description: `Pitch Pals Pro Monthly Plan via ${paymentMethod}`,
    },
  });

  await emitNotification({
    userId: user.id,
    type: 'PREMIUM_ACTIVATED',
    title: 'Welcome to Pitch Pals Pro!',
    body: 'Priority squad matching, advanced filters, and unlimited recurring games are now active.',
    link: '/app/wallet',
  });

  return res.json({ user: serializeUser(updated) });
});

export default router;
