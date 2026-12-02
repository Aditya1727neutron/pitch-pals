import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth, requireRole } from '../middleware/auth.js';
import { serializeVenue } from '../lib/serializers.js';
import { getLocalDateStr } from '../lib/date.js';

const router = Router();

router.use(requireAuth, requireRole('VENUE_OWNER'));

router.get('/dashboard', async (req: AuthedRequest, res) => {
  const venues = await prisma.venue.findMany({
    where: { ownerId: req.userId },
    include: {
      slots: { orderBy: [{ date: 'asc' }, { startTime: 'asc' }] },
      bookings: {
        include: {
          user: { select: { id: true, name: true, college: true } },
          squad: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      },
      reviews: {
        include: { user: { select: { id: true, name: true, avatarColor: true, college: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  const todayStr = getLocalDateStr(0);
  const tomorrowStr = getLocalDateStr(1);

  const allBookings = venues.flatMap((v) =>
    v.bookings.map((b) => ({ ...b, venueName: v.name }))
  );
  const todayBookings = allBookings.filter((b) => b.date === todayStr && b.status !== 'CANCELLED');
  const activeBookings = allBookings.filter((b) => b.status !== 'CANCELLED');

  const monthRevenue = activeBookings.reduce((s, b) => s + b.totalAmount, 0);
  const commissionPayable = activeBookings.reduce((s, b) => s + b.commissionAmount, 0);

  const allSlots = venues.flatMap((v) => v.slots.map((sl) => ({ ...sl, venueName: v.name, venuePrice: v.pricePerHour })));
  const nonBlockedSlots = allSlots.filter((s) => !s.isBlocked);
  const bookedSlotsCount = nonBlockedSlots.filter((s) => s.bookingId !== null).length;
  const occupancyPct = nonBlockedSlots.length > 0 ? Math.round((bookedSlotsCount / nonBlockedSlots.length) * 100) : 0;

  const emptySlotAlerts = allSlots
    .filter((s) => (s.date === todayStr || s.date === tomorrowStr) && !s.isBlocked && !s.bookingId)
    .slice(0, 8);

  // Daily trend across the 7-day window
  const dailyTrend = Array.from({ length: 7 }, (_, i) => {
    const dStr = getLocalDateStr(i);
    const dayBookings = activeBookings.filter((b) => b.date === dStr);
    return {
      date: dStr.slice(5),
      bookings: dayBookings.length,
      revenue: dayBookings.reduce((s, b) => s + b.totalAmount, 0),
    };
  });

  // Peak hours heatmap summary
  const hours = ['06:00', '07:00', '17:00', '18:00', '19:00', '20:00', '21:00'];
  const peakHours = hours.map((h) => {
    const matching = allSlots.filter((s) => s.startTime === h);
    const booked = matching.filter((s) => s.bookingId !== null).length;
    return {
      hour: h,
      booked,
      total: matching.length,
      pct: matching.length > 0 ? Math.round((booked / matching.length) * 100) : 0,
    };
  });

  // Repeat squads / hosts
  const squadCounts = new Map<string, { name: string; bookings: number; spend: number }>();
  for (const b of activeBookings) {
    const key = b.squad?.name || b.user.name;
    const prev = squadCounts.get(key) || { name: key, bookings: 0, spend: 0 };
    prev.bookings += 1;
    prev.spend += b.totalAmount;
    squadCounts.set(key, prev);
  }
  const repeatSquads = Array.from(squadCounts.values())
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 5);

  const reviewsInbox = venues
    .flatMap((v) => v.reviews.map((r) => ({ ...r, venueName: v.name })))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  return res.json({
    venues: venues.map((v) => serializeVenue(v)),
    kpis: {
      todayBookingsCount: todayBookings.length,
      occupancyPct,
      monthRevenue,
      commissionPayable,
      netPayout: monthRevenue - commissionPayable,
    },
    emptySlotAlerts,
    recentBookings: allBookings.slice(0, 20),
    dailyTrend,
    peakHours,
    repeatSquads,
    reviewsInbox,
  });
});

router.patch('/venues/:id', async (req: AuthedRequest, res) => {
  const venue = await prisma.venue.findUnique({ where: { id: String(req.params.id) } });
  if (!venue || venue.ownerId !== req.userId) {
    return res.status(404).json({ error: 'Venue not found or unauthorized' });
  }

  const schema = z.object({
    name: z.string().min(2).optional(),
    area: z.string().min(2).optional(),
    address: z.string().min(4).optional(),
    pricePerHour: z.number().int().min(100).max(15000).optional(),
    peakPricePerHour: z.number().int().min(100).max(20000).optional(),
    openHours: z.string().optional(),
    description: z.string().max(400).optional(),
    featured: z.boolean().optional(),
    sports: z.array(z.string()).optional(),
    amenities: z.array(z.string()).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid venue update' });
  }

  const d = parsed.data;
  const updated = await prisma.venue.update({
    where: { id: venue.id },
    data: {
      name: d.name,
      area: d.area,
      address: d.address,
      pricePerHour: d.pricePerHour,
      peakPricePerHour: d.peakPricePerHour,
      openHours: d.openHours,
      description: d.description,
      featured: d.featured,
      sportsJson: d.sports ? JSON.stringify(d.sports) : undefined,
      amenitiesJson: d.amenities ? JSON.stringify(d.amenities) : undefined,
    },
  });

  return res.json({ venue: serializeVenue(updated) });
});

router.get('/venues/:id/slots', async (req: AuthedRequest, res) => {
  const venue = await prisma.venue.findUnique({ where: { id: String(req.params.id) } });
  if (!venue || venue.ownerId !== req.userId) {
    return res.status(404).json({ error: 'Venue not found' });
  }

  const slots = await prisma.venueSlot.findMany({
    where: { venueId: venue.id },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  });

  const bookingIds = slots.map((s) => s.bookingId).filter(Boolean) as string[];
  const bookings = await prisma.booking.findMany({
    where: { id: { in: bookingIds } },
    include: {
      user: { select: { name: true } },
      squad: { select: { name: true } },
    },
  });
  const bookingMap = new Map(bookings.map((b) => [b.id, b]));

  return res.json({
    slots: slots.map((s) => ({
      ...s,
      booking: s.bookingId ? bookingMap.get(s.bookingId) || null : null,
    })),
  });
});

router.patch('/slots/:slotId', async (req: AuthedRequest, res) => {
  const slot = await prisma.venueSlot.findUnique({
    where: { id: String(req.params.slotId) },
    include: { venue: true },
  });
  if (!slot || slot.venue.ownerId !== req.userId) {
    return res.status(404).json({ error: 'Slot not found' });
  }

  const data: { isBlocked?: boolean; discountPct?: number } = {};
  if (typeof req.body?.isBlocked === 'boolean') data.isBlocked = req.body.isBlocked;
  if (typeof req.body?.discountPct === 'number') {
    data.discountPct = Math.max(0, Math.min(60, req.body.discountPct));
  }

  const updated = await prisma.venueSlot.update({
    where: { id: slot.id },
    data,
  });

  return res.json({ slot: updated });
});

router.get('/bookings', async (req: AuthedRequest, res) => {
  const venues = await prisma.venue.findMany({ where: { ownerId: req.userId }, select: { id: true } });
  const venueIds = venues.map((v) => v.id);

  const bookings = await prisma.booking.findMany({
    where: { venueId: { in: venueIds } },
    include: {
      venue: { select: { id: true, name: true, area: true } },
      user: { select: { id: true, name: true, college: true } },
      squad: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return res.json({ bookings });
});

router.patch('/bookings/:bookingId', async (req: AuthedRequest, res) => {
  const booking = await prisma.booking.findUnique({
    where: { id: String(req.params.bookingId) },
    include: { venue: true },
  });
  if (!booking || booking.venue.ownerId !== req.userId) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  const status = String(req.body?.status || '');
  if (!['CONFIRMED', 'COMPLETED', 'CANCELLED'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status },
  });
  return res.json({ booking: updated });
});

export default router;
