import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { emitNotification, getIO, getOnlineUserIds, isUserOnline, pickDemoReply } from '../socket.js';
import { safeJsonParse } from '../lib/geo.js';

const router = Router();

router.get('/conversations', requireAuth, async (req: AuthedRequest, res) => {
  const onlineSet = new Set(getOnlineUserIds());
  const memberships = await prisma.conversationParticipant.findMany({
    where: { userId: req.userId },
    include: {
      conversation: {
        include: {
          game: { select: { id: true, title: true, sport: true, date: true, startTime: true, status: true } },
          squad: { select: { id: true, name: true, sport: true, crest: true } },
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  avatarColor: true,
                  showOnline: true,
                  isDemo: true,
                  reliabilityScore: true,
                  college: true,
                },
              },
            },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            include: { sender: { select: { id: true, name: true } } },
          },
        },
      },
    },
    orderBy: { conversation: { updatedAt: 'desc' } },
  });

  const conversations = memberships.map((m) => {
    const c = m.conversation;
    const others = c.participants
      .filter((p) => p.userId !== req.userId)
      .map((p) => ({
        id: p.user.id,
        name: p.user.name,
        avatarColor: p.user.avatarColor,
        college: p.user.college,
        isOnline:
          p.user.showOnline &&
          (onlineSet.has(p.user.id) || (p.user.isDemo && p.user.reliabilityScore >= 88)),
        lastReadAt: p.lastReadAt,
      }));

    const displayTitle =
      c.type === 'DIRECT'
        ? others[0]?.name || 'Direct Message'
        : c.title || c.game?.title || c.squad?.name || 'Group Chat';

    const lastMsg = c.messages[0] || null;

    return {
      id: c.id,
      type: c.type,
      title: displayTitle,
      gameId: c.gameId,
      game: c.game,
      squadId: c.squadId,
      squad: c.squad,
      unreadCount: m.unreadCount,
      others,
      lastMessage: lastMsg
        ? {
            id: lastMsg.id,
            content: lastMsg.content,
            messageType: lastMsg.messageType,
            senderId: lastMsg.senderId,
            senderName: lastMsg.sender.name,
            createdAt: lastMsg.createdAt,
          }
        : null,
      updatedAt: c.updatedAt,
    };
  });

  return res.json({ conversations });
});

router.post('/direct', requireAuth, async (req: AuthedRequest, res) => {
  const targetUserId = String(req.body?.targetUserId || '');
  if (!targetUserId || targetUserId === req.userId) {
    return res.status(400).json({ error: 'Valid target user required' });
  }
  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) return res.status(404).json({ error: 'Player not found' });

  // Find existing DIRECT conversation with exactly these 2 users
  const myDirects = await prisma.conversation.findMany({
    where: {
      type: 'DIRECT',
      AND: [
        { participants: { some: { userId: req.userId } } },
        { participants: { some: { userId: targetUserId } } },
      ],
    },
    include: { participants: true },
  });

  const exact = myDirects.find((c) => c.participants.length === 2);
  if (exact) {
    return res.json({ conversationId: exact.id });
  }

  const created = await prisma.conversation.create({
    data: {
      type: 'DIRECT',
      participants: {
        create: [{ userId: req.userId! }, { userId: targetUserId }],
      },
    },
  });

  return res.status(201).json({ conversationId: created.id });
});

router.get('/conversations/:id/messages', requireAuth, async (req: AuthedRequest, res) => {
  const convId = String(req.params.id);
  const membership = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId: convId, userId: req.userId! } },
  });
  if (!membership) {
    return res.status(403).json({ error: 'Not a participant in this conversation' });
  }

  await prisma.conversationParticipant.update({
    where: { id: membership.id },
    data: { unreadCount: 0, lastReadAt: new Date() },
  });

  const messages = await prisma.message.findMany({
    where: { conversationId: convId },
    include: {
      sender: { select: { id: true, name: true, avatarColor: true } },
    },
    orderBy: { createdAt: 'asc' },
    take: 120,
  });

  const others = await prisma.conversationParticipant.findMany({
    where: { conversationId: convId, userId: { not: req.userId } },
    select: { userId: true, lastReadAt: true },
  });

  getIO()?.to(`conv:${convId}`).emit('chat:read', {
    conversationId: convId,
    userId: req.userId,
    readAt: new Date().toISOString(),
  });

  return res.json({
    messages: messages.map((m) => ({
      ...m,
      metadata: safeJsonParse<Record<string, unknown> | null>(m.metadataJson, null),
    })),
    otherReadStates: others,
  });
});

router.post('/conversations/:id/read', requireAuth, async (req: AuthedRequest, res) => {
  const convId = String(req.params.id);
  const membership = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId: convId, userId: req.userId! } },
  });
  if (!membership) return res.status(403).json({ error: 'Not a participant' });

  await prisma.conversationParticipant.update({
    where: { id: membership.id },
    data: { unreadCount: 0, lastReadAt: new Date() },
  });

  getIO()?.to(`conv:${convId}`).emit('chat:read', {
    conversationId: convId,
    userId: req.userId,
    readAt: new Date().toISOString(),
  });

  return res.json({ ok: true });
});

const sendMsgSchema = z.object({
  content: z.string().trim().min(1, 'Message cannot be empty').max(1000),
  messageType: z.enum(['TEXT', 'GAME_CARD', 'LOCATION_CARD']).default('TEXT'),
  metadata: z.record(z.unknown()).optional(),
});

router.post('/conversations/:id/messages', requireAuth, async (req: AuthedRequest, res) => {
  const convId = String(req.params.id);
  const parsed = sendMsgSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message' });
  }

  const membership = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId: convId, userId: req.userId! } },
  });
  if (!membership) {
    return res.status(403).json({ error: 'Not a participant in this conversation' });
  }

  const { content, messageType, metadata } = parsed.data;

  const message = await prisma.message.create({
    data: {
      conversationId: convId,
      senderId: req.userId!,
      content,
      messageType,
      metadataJson: metadata ? JSON.stringify(metadata) : null,
    },
    include: {
      sender: { select: { id: true, name: true, avatarColor: true } },
    },
  });

  await prisma.conversation.update({
    where: { id: convId },
    data: { updatedAt: new Date() },
  });

  // Update unread counts for other participants
  const otherParticipants = await prisma.conversationParticipant.findMany({
    where: { conversationId: convId, userId: { not: req.userId! } },
    include: {
      user: { select: { id: true, name: true, avatarColor: true, isDemo: true, notifyChatMessages: true } },
    },
  });

  await prisma.conversationParticipant.updateMany({
    where: { conversationId: convId, userId: { not: req.userId! } },
    data: { unreadCount: { increment: 1 } },
  });

  const payload = {
    ...message,
    metadata: metadata || null,
  };

  const io = getIO();
  io?.to(`conv:${convId}`).emit('message:new', payload);

  for (const op of otherParticipants) {
    io?.to(`user:${op.userId}`).emit('chat:unread', {
      conversationId: convId,
      senderName: message.sender.name,
      preview: content.slice(0, 60),
    });
    if (isUserOnline(op.userId) && op.user.notifyChatMessages) {
      await emitNotification({
        userId: op.userId,
        type: 'NEW_MESSAGE',
        title: `Message from ${message.sender.name}`,
        body: content.slice(0, 80),
        link: `/app/chat?c=${convId}`,
      });
    }
  }

  // Smart demo auto-reply: only from an offline demo teammate so real multi-tab users never get spoofed
  const offlineDemoTeammate = otherParticipants.find(
    (op) => op.user.isDemo && !isUserOnline(op.userId)
  );
  if (offlineDemoTeammate) {
    const bot = offlineDemoTeammate.user;
    const replyDelay = 1200 + Math.floor(Math.random() * 1100);
    setTimeout(async () => {
      try {
        io?.to(`conv:${convId}`).emit('typing:update', {
          conversationId: convId,
          userId: bot.id,
          userName: bot.name,
          isTyping: true,
        });
        setTimeout(async () => {
          try {
            const replyText = pickDemoReply(content);
            const botMsg = await prisma.message.create({
              data: {
                conversationId: convId,
                senderId: bot.id,
                content: replyText,
                messageType: 'TEXT',
              },
              include: {
                sender: { select: { id: true, name: true, avatarColor: true } },
              },
            });
            await prisma.conversation.update({ where: { id: convId }, data: { updatedAt: new Date() } });
            await prisma.conversationParticipant.updateMany({
              where: { conversationId: convId, userId: { not: bot.id } },
              data: { unreadCount: { increment: 1 } },
            });
            io?.to(`conv:${convId}`).emit('typing:update', {
              conversationId: convId,
              userId: bot.id,
              userName: bot.name,
              isTyping: false,
            });
            io?.to(`conv:${convId}`).emit('message:new', { ...botMsg, metadata: null });
          } catch (err) {
            console.error('Demo auto-reply error:', err);
          }
        }, 900);
      } catch (err) {
        console.error('Demo typing error:', err);
      }
    }, replyDelay);
  }

  return res.status(201).json({ message: payload });
});

export default router;
