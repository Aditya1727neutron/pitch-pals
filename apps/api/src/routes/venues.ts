import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { serializeVenue } from '../lib/serializers.js';
import { emitNotification } from '../socket.js';
import { getLocalDateStr } from '../lib/date.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const viewer = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!viewer) return res.status(404).json({ error: 'User not found' });

  const vLat = req.query.lat ? Number(req.query.lat) : viewer.lat;
  const vLng = req.query.lng ? Number(req.query.lng) : viewer.lng;
  const sport = req.query.sport as string | undefined;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
  const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : 30;
  const search = (req.query.search as string | undefined)?.toLowerCase().trim();
  const todayStr = getLocalDateStr(0);

  const [venues, favs] = await Promise.all([
    prisma.venue.findMany({
      include: {
        slots: {
          where: { date: todayStr, isBlocked: false, bookingId: null },
          orderBy: { startTime: 'asc' },
          take: 6,
        },
        _count: { select: { reviews: true } },
      },
      orderBy: [{ featured: 'desc' }, { rating: 'desc' }],
    }),
    prisma.favouriteVenue.findMany({
      where: { userId: viewer.id },
      select: { venueId: true },
    }),
  ]);

  const favSet = new Set(favs.map((f) => f.venueId));

  const results = venues
    .map((v) => ({
      ...serializeVenue(v, vLat, vLng),
      todaySlots: v.slots,
      reviewCount: v._count.reviews,
      isFavourite: favSet.has(v.id),
    }))
    .filter((v) => {
      if (maxDistance && v.distanceKm !== null && v.distanceKm > maxDistance) return false;
      if (sport && sport !== 'All' && !v.sports.includes(sport)) return false;
      if (maxPrice && v.pricePerHour > maxPrice) return false;
      if (search) {
        const hay = `${v.name} ${v.area} ${v.address} ${v.sports.join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

  results.sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
  return res.json({ venues: results });
});

router.get('/bookings/me', requireAuth, async (req: AuthedRequest, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.userId },
    include: {
      venue: { select: { id: true, name: true, area: true, address: true } },
      squad: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  return res.json({ bookings });
});

router.get('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const venueId = String(req.params.id);
  const viewer = await prisma.user.findUnique({ where: { id: req.userId } });
  const venue = await prisma.venue.findUnique({
    where: { id: venueId },
    include: {
      slots: { orderBy: [{ date: 'asc' }, { startTime: 'asc' }] },
      reviews: {
        include: { user: { select: { id: true, name: true, avatarColor: true, college: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });
  if (!venue) return res.status(404).json({ error: 'Venue not found' });

  const fav = await prisma.favouriteVenue.findUnique({
    where: { userId_venueId: { userId: req.userId!, venueId: venue.id } },
  });

  return res.json({
    venue: {
      ...serializeVenue(venue, viewer?.lat, viewer?.lng),
      isFavourite: Boolean(fav),
    },
    slots: venue.slots,
    reviews: venue.reviews,
  });
});

router.post('/:id/favourite', requireAuth, async (req: AuthedRequest, res) => {
  const venueId = String(req.params.id);
  const existing = await prisma.favouriteVenue.findUnique({
    where: { userId_venueId: { userId: req.userId!, venueId } },
  });
  if (existing) {
    await prisma.favouriteVenue.delete({ where: { id: existing.id } });
    return res.json({ isFavourite: false });
  } else {
    await prisma.favouriteVenue.create({ data: { userId: req.userId!, venueId } });
    return res.json({ isFavourite: true });
  }
});

const bookSchema = z.object({
  slotId: z.string(),
  mode: z.enum(['SOLO', 'SQUAD']).default('SOLO'),
  squadId: z.string().optional(),
  headcount: z.number().int().min(1).max(22).default(1),
  paymentMethod: z.enum(['UPI', 'CARD', 'WALLET']).default('UPI'),
});

router.post('/:id/book', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = bookSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking request' });
  }
  const { slotId, mode, squadId, headcount, paymentMethod } = parsed.data;
  const venue = await prisma.venue.findUnique({ where: { id: String(req.params.id) } });
  const slot = await prisma.venueSlot.findUnique({ where: { id: slotId } });
  const user = await prisma.user.findUnique({ where: { id: req.userId } });

  if (!venue || !slot || !user || slot.venueId !== venue.id) {
    return res.status(404).json({ error: 'Venue or slot not found' });
  }
  if (slot.isBlocked || slot.bookingId) {
    return res.status(409).json({ error: 'This slot is no longer available' });
  }

  const hour = Number(slot.startTime.split(':')[0]);
  const basePrice = hour >= 18 && hour <= 21 ? venue.peakPricePerHour : venue.pricePerHour;
  const totalAmount = Math.round(basePrice * (1 - slot.discountPct / 100));
  const splitHeadcount = mode === 'SQUAD' ? Math.max(2, headcount) : 1;
  const perHeadCharge = Math.ceil(totalAmount / splitHeadcount);

  if (paymentMethod === 'WALLET' && user.walletBalance < perHeadCharge) {
    return res.status(400).json({ error: `Insufficient wallet balance (need ₹${perHeadCharge}). Top up or choose UPI.` });
  }

  const commissionAmount = Math.round(totalAmount * 0.12);
  const bookingCode = `PP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const booking = await prisma.booking.create({
    data: {
      venueId: venue.id,
      userId: user.id,
      squadId: squadId || null,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      headcount: splitHeadcount,
      totalAmount,
      commissionAmount,
      status: 'CONFIRMED',
      paymentMethod,
      bookingCode,
    },
  });

  await prisma.venueSlot.update({
    where: { id: slot.id },
    data: { bookingId: booking.id },
  });

  if (paymentMethod === 'WALLET') {
    await prisma.user.update({
      where: { id: user.id },
      data: { walletBalance: { decrement: perHeadCharge } },
    });
  }

  await prisma.transaction.create({
    data: {
      userId: user.id,
      type: 'CHARGE',
      amount: perHeadCharge,
      description: `Venue slot at ${venue.name} (${slot.date} ${slot.startTime})${mode === 'SQUAD' ? ` · Split ${splitHeadcount} ways` : ''}`,
    },
  });

  await emitNotification({
    userId: user.id,
    type: 'BOOKING_CONFIRMED',
    title: `Slot confirmed at ${venue.name}`,
    body: `Code ${bookingCode} · ${slot.date} at ${slot.startTime}. Your share: ₹${perHeadCharge}.`,
    link: `/app/venues/${venue.id}`,
  });

  // Notify venue owner too
  await emitNotification({
    userId: venue.ownerId,
    type: 'NEW_BOOKING',
    title: `New booking at ${venue.name}`,
    body: `${user.name} booked ${slot.date} ${slot.startTime}-${slot.endTime} (₹${totalAmount}).`,
    link: '/venue',
  });

  return res.status(201).json({
    booking,
    perHeadCharge,
    splitHeadcount,
  });
});

router.post('/:id/reviews', requireAuth, async (req: AuthedRequest, res) => {
  const schema = z.object({
    rating: z.number().int().min(1).max(5),
    comment: z.string().trim().min(3).max(500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid review' });
  }
  const venueId = String(req.params.id);
  const review = await prisma.review.create({
    data: {
      venueId,
      userId: req.userId!,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    },
    include: { user: { select: { id: true, name: true, avatarColor: true, college: true } } },
  });

  const all = await prisma.review.findMany({ where: { venueId } });
  const avg = Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10;
  await prisma.venue.update({ where: { id: venueId }, data: { rating: avg } });

  return res.status(201).json({ review, averageRating: avg });
});

export default router;
