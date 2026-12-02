import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import request from 'supertest';
import { io as ioClient, Socket } from 'socket.io-client';
import { app } from '../index.js';
import { initSocket } from '../socket.js';
import { prisma } from '../lib/prisma.js';

describe('Real-Time Two-User Socket.IO Chat', () => {
  let server: http.Server;
  let port: number;
  let aaravCookie: string;
  let rohanCookie: string;
  let socketAarav: Socket;
  let socketRohan: Socket;
  let dmConvId: string;

  beforeAll(async () => {
    await prisma.$connect();
    server = http.createServer(app);
    initSocket(server, 'http://localhost:5173');
    await new Promise<void>((resolve) => {
      server.listen(0, () => {
        const addr = server.address();
        port = typeof addr === 'object' && addr ? addr.port : 4099;
        resolve();
      });
    });

    const resA = await request(app).post('/api/auth/demo').send({ role: 'PLAYER' });
    const resR = await request(app).post('/api/auth/demo').send({ role: 'PLAYER_2' });
    const rawA = resA.headers['set-cookie'];
    const rawR = resR.headers['set-cookie'];
    aaravCookie = (Array.isArray(rawA) ? rawA[0] : rawA).split(';')[0];
    rohanCookie = (Array.isArray(rawR) ? rawR[0] : rawR).split(';')[0];

    const rohanId = resR.body.user.id;
    const dmRes = await request(app)
      .post('/api/chat/direct')
      .set('Cookie', aaravCookie)
      .send({ targetUserId: rohanId });
    dmConvId = dmRes.body.conversationId;

    socketAarav = ioClient(`http://localhost:${port}`, {
      extraHeaders: { cookie: aaravCookie },
      transports: ['websocket'],
    });
    socketRohan = ioClient(`http://localhost:${port}`, {
      extraHeaders: { cookie: rohanCookie },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise<void>((r) => socketAarav.on('connect', r)),
      new Promise<void>((r) => socketRohan.on('connect', r)),
    ]);

    socketAarav.emit('conversation:join', dmConvId);
    socketRohan.emit('conversation:join', dmConvId);
    await new Promise((r) => setTimeout(r, 80));
  });

  afterAll(async () => {
    socketAarav?.disconnect();
    socketRohan?.disconnect();
    await new Promise<void>((r) => server.close(() => r()));
    await prisma.$disconnect();
  });

  it('delivers typing indicators and messages in real time between two connected users', async () => {
    const typingPromise = new Promise<any>((resolve) => {
      socketRohan.once('typing:update', resolve);
    });
    socketAarav.emit('typing:start', { conversationId: dmConvId, userName: 'Aarav Mehta' });
    const typingEvent = await typingPromise;
    expect(typingEvent.isTyping).toBe(true);
    expect(typingEvent.conversationId).toBe(dmConvId);

    const uniqueText = `Real-time sync check ${Date.now()}`;
    const msgPromise = new Promise<any>((resolve) => {
      socketRohan.once('message:new', resolve);
    });

    const postRes = await request(app)
      .post(`/api/chat/conversations/${dmConvId}/messages`)
      .set('Cookie', aaravCookie)
      .send({ content: uniqueText, messageType: 'TEXT' });
    expect(postRes.status).toBe(201);

    const received = await msgPromise;
    expect(received.content).toBe(uniqueText);

    // Rohan replies back in real time
    const replyText = `Copy that live ${Date.now()}`;
    const backPromise = new Promise<any>((resolve) => {
      socketAarav.once('message:new', resolve);
    });

    await request(app)
      .post(`/api/chat/conversations/${dmConvId}/messages`)
      .set('Cookie', rohanCookie)
      .send({ content: replyText, messageType: 'TEXT' });

    const backMsg = await backPromise;
    expect(backMsg.content).toBe(replyText);

    // Verify persistence in DB
    const listRes = await request(app)
      .get(`/api/chat/conversations/${dmConvId}/messages`)
      .set('Cookie', aaravCookie);
    expect(listRes.status).toBe(200);
    const contents = listRes.body.messages.map((m: any) => m.content);
    expect(contents).toContain(uniqueText);
    expect(contents).toContain(replyText);
  });
});
