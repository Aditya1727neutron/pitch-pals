import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { COOKIE_NAME, verifyToken } from './middleware/auth.js';
import { prisma } from './lib/prisma.js';

let ioInstance: Server | null = null;
const onlineUsers = new Map<string, Set<string>>();

export function getIO(): Server | null {
  return ioInstance;
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineUsers.keys());
}

export function isUserOnline(userId: string): boolean {
  return onlineUsers.has(userId);
}

const DEMO_REPLIES = [
  { keywords: ['time', '7', '8', '6', 'when', 'late'], replies: ['7:30 PM works great for me!', 'I can reach 10 mins early to warm up.', 'Lock the slot, I am free after 6:30!'] },
  { keywords: ['turf', 'venue', 'where', 'location', 'court'], replies: ['Which turf are we booking? Green Field is super close.', 'Drop the venue pin here once locked!', 'Courts at Saket Sports Hub have fresh floodlights.'] },
  { keywords: ['in', 'join', 'squad', 'ready', 'play', 'spot'], replies: ['Count me in! Just split the cost on Pitch Pals.', 'I am in — bringing an extra match ball too.', 'Let us fill the last 2 spots and lock the venue!'] },
  { keywords: ['fee', 'cost', 'split', 'pay', '₹', 'rs'], replies: ['Per head split is super reasonable, paid my share.', 'Love that the hold refunds automatically if we do not fill!'] },
];

export function pickDemoReply(messageText: string): string {
  const lower = messageText.toLowerCase();
  for (const bucket of DEMO_REPLIES) {
    if (bucket.keywords.some((kw) => lower.includes(kw))) {
      return bucket.replies[Math.floor(Math.random() * bucket.replies.length)];
    }
  }
  const fallback = [
    "I'm in! See you on the pitch.",
    'Sounds good — let me know once the squad is full.',
    'Can we make it 7:30? Either way works if everyone is set.',
    'Just checked my schedule, I am good to go!',
  ];
  return fallback[Math.floor(Math.random() * fallback.length)];
}

export function initSocket(httpServer: HttpServer, clientOrigin: string | string[]): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: clientOrigin,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const rawCookie = socket.handshake.headers.cookie || '';
    const parsed = parseCookies(rawCookie);
    const token = parsed[COOKIE_NAME];
    if (!token) {
      return next(new Error('Unauthorized'));
    }
    const payload = verifyToken(token);
    if (!payload) {
      return next(new Error('Invalid token'));
    }
    (socket as Socket & { userId?: string }).userId = payload.userId;
    next();
  });

  io.on('connection', async (socket) => {
    const userId = (socket as Socket & { userId: string }).userId;
    if (!userId) return;

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId)!.add(socket.id);
    socket.join(`user:${userId}`);

    // Join all conversations this user is part of
    const memberships = await prisma.conversationParticipant.findMany({
      where: { userId },
      select: { conversationId: true },
    });
    for (const m of memberships) {
      socket.join(`conv:${m.conversationId}`);
    }

    io.emit('presence:update', { onlineUserIds: getOnlineUserIds() });

    socket.on('conversation:join', (conversationId: string) => {
      if (conversationId) {
        socket.join(`conv:${conversationId}`);
      }
    });

    socket.on('typing:start', ({ conversationId, userName }: { conversationId: string; userName: string }) => {
      socket.to(`conv:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        userName,
        isTyping: true,
      });
    });

    socket.on('typing:stop', ({ conversationId, userName }: { conversationId: string; userName: string }) => {
      socket.to(`conv:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        userName,
        isTyping: false,
      });
    });

    socket.on('disconnect', () => {
      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
        }
      }
      io.emit('presence:update', { onlineUserIds: getOnlineUserIds() });
    });
  });

  ioInstance = io;
  return io;
}

function parseCookies(header: string): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export async function emitNotification(params: {
  userId: string;
  type: string;
  title: string;
  body: string;
  link?: string;
}) {
  const notif = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      link: params.link,
    },
  });
  ioInstance?.to(`user:${params.userId}`).emit('notification:new', notif);
  return notif;
}
