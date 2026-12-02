import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import gamesRoutes from './routes/games.js';
import playersRoutes from './routes/players.js';
import venuesRoutes from './routes/venues.js';
import squadsRoutes from './routes/squads.js';
import chatRoutes from './routes/chat.js';
import notificationsRoutes from './routes/notifications.js';
import walletRoutes from './routes/wallet.js';
import ladderRoutes from './routes/ladder.js';
import venuePortalRoutes from './routes/venuePortal.js';
import liveRoutes from './routes/live.js';
import { initSocket } from './socket.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

export const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT || 4000);
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const RAILWAY_URL = process.env.RAILWAY_PUBLIC_DOMAIN
  ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
  : null;
const RENDER_URL = process.env.RENDER_EXTERNAL_URL || null;
const ALLOWED_ORIGINS = Array.from(
  new Set(
    [CLIENT_URL, RAILWAY_URL, RENDER_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'].filter(
      (v): v is string => Boolean(v)
    )
  )
);

app.use(
  helmet({
    crossOriginResourcePolicy: false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://*.tile.openstreetmap.org',
          'https://unpkg.com',
          'https:',
        ],
        connectSrc: ["'self'", 'ws:', 'wss:', 'https:'],
      },
    },
  })
);
app.use(
  cors({
    origin: ALLOWED_ORIGINS,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'pitch-pals-api', city: process.env.DEMO_CITY || 'delhi-ncr' });
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/players', playersRoutes);
app.use('/api/venues', venuesRoutes);
app.use('/api/squads', squadsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/ladder', ladderRoutes);
app.use('/api/venue-portal', venuePortalRoutes);
app.use('/api/live-nearby', liveRoutes);

const webDistPath = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(webDistPath)) {
  app.use(express.static(webDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    return res.sendFile(path.join(webDistPath, 'index.html'));
  });
}

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const isTestEnv = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';

if (!isTestEnv) {
  const httpServer = http.createServer(app);
  initSocket(httpServer, ALLOWED_ORIGINS);
  httpServer.listen(PORT, () => {
    console.log(`Pitch Pals API running on http://localhost:${PORT}`);
  });
}
