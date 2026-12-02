import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: req.userId },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
    prisma.notification.count({
      where: { userId: req.userId, isRead: false },
    }),
  ]);
  return res.json({ notifications, unreadCount });
});

router.post('/:id/read', requireAuth, async (req: AuthedRequest, res) => {
  await prisma.notification.updateMany({
    where: { id: String(req.params.id), userId: req.userId },
    data: { isRead: true },
  });
  return res.json({ ok: true });
});

router.post('/read-all', requireAuth, async (req: AuthedRequest, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.userId, isRead: false },
    data: { isRead: true },
  });
  return res.json({ ok: true });
});

export default router;
