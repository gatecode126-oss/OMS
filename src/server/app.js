/**
 * @file src/app.js
 * @description Main Express application instance configuration. Sets up middlewares, modular routing, and error handlers.
 * @author Antigravity
 */

import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';

// Configuration Imports
import corsOptions from './config/cors.js';
import logger from './config/logger.js';

// Middleware Imports
import { errorMiddleware } from './middlewares/error.middleware.js';
import { loggerMiddleware } from './middlewares/logger.middleware.js';

// Global Router Import
import globalRouter from './routes/index.js';
import eventRoutes from './routes/eventRoutes.js';
import adminRouter from './modules/admin/admin.routes.js';
import { authenticate } from './middlewares/auth.middleware.js';
import { tenantMiddleware } from './middlewares/tenant.middleware.js';
import { checkRoleAccess } from './middlewares/roleGuard.middleware.js';
import { branchScopeMiddleware } from './middlewares/branchScope.middleware.js';
import publicRouter from './modules/companies/public.routes.js';
import redisClient from './config/redis.js';
import { getIO } from './config/socket.js';
import presenceService from './modules/chat/services/presence.service.js';
import systemRouter from './routes/system.routes.js';
import healthRouter from './routes/health.routes.js';
import { correlationMiddleware, sanitizeInputMiddleware } from './middlewares/security.middleware.js';

const app = express();

// Configure trust proxy for correct client IP detection under reverse proxies (essential for express-rate-limit)
app.set('trust proxy', 1);

// ─── SECURITY MIDDLEWARES ────────────────────────────────────────────────────
app.use(correlationMiddleware);
app.use(helmet());

// The web app is served by this same server (Next.js, see server.js), so same-origin
// requests skip the CORS origin check; cross-origin callers still go through corsOptions.
const corsHandler = cors(corsOptions);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      const requestHost = req.headers['x-forwarded-host'] || req.headers.host;
      if (originHost === requestHost) return next();
    } catch {
      // malformed Origin header — fall through to the regular CORS check
    }
  }
  return corsHandler(req, res, next);
});

// ─── PERFORMANCE ─────────────────────────────────────────────────────────────
// gzip/deflate JSON responses (employee lists, reports, chat history are large)
app.use(compression({ threshold: 1024 }));

// Sanitize MongoDB inputs to prevent Query Injection attacks
app.use(mongoSanitize());

// Rate Limiting Config
// Per-IP limits per 15 minutes. Defaults are unchanged; production deployments can raise them
// with API_RATE_LIMIT_MAX / AUTH_RATE_LIMIT_MAX (a single dashboard session makes well over
// 100 API calls in 15 minutes because of live refresh).
const envLimit = (name) => {
  const value = parseInt(process.env[name] || '', 10);
  return Number.isFinite(value) && value > 0 ? value : null;
};

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  // On Vercel the production default would lock a single dashboard user out within minutes
  max: envLimit('API_RATE_LIMIT_MAX') ?? (process.env.NODE_ENV === 'development' ? 10000 : (process.env.VERCEL ? 5000 : 100)), // Limit each IP to 10000 requests in dev, 100 in production
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many requests from this IP, please try again after 15 minutes.'
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: envLimit('AUTH_RATE_LIMIT_MAX') ?? (process.env.NODE_ENV === 'development' ? 1000 : 15), // Limit each IP to 1000 attempts in dev, 15 in production
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'fail',
    message: 'Too many login attempts from this IP, please try again after 15 minutes.'
  }
});

// Apply rate limiting
app.use('/api', generalLimiter);
app.use('/api/v1/auth', authLimiter);

// ─── REQUEST PARSING ─────────────────────────────────────────────────────────
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use(sanitizeInputMiddleware);

// ─── REQUEST LOGGING ─────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
}
app.use(loggerMiddleware);

// ─── STATIC FILE VAULT ───────────────────────────────────────────────────────
app.use('/uploads', express.static('uploads'));

// ─── HEALTH & METRICS ROUTES ──────────────────────────────────────────────────
app.use('/health', healthRouter);
app.use('/api/health', healthRouter);

// ─── PUBLIC BRANDING ROUTES ──────────────────────────────────────────────────
app.use('/api/public', publicRouter);

// ─── SYSTEM MONITORING ROUTES ────────────────────────────────────────────────
app.use('/api/system', systemRouter);

// ─── PRESENCE REST ENDPOINTS ────────────────────────────────────────────────
app.get('/api/presence/:userId', authenticate, async (req, res, next) => {
  try {
    const presence = await presenceService.getUserPresence(req.params.userId);
    return res.status(200).json(presence);
  } catch (err) {
    next(err);
  }
});

app.get('/api/presence/company/:companyId', authenticate, async (req, res, next) => {
  try {
    const result = await presenceService.getCompanyOnlineUsers(req.user.role === 'super_admin' ? req.params.companyId : req.user.companyId);
    return res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// ─── GLOBAL MODULAR ROUTING BINDING ─────────────────────────────────────────
app.use('/api/v1', (req, res, next) => {
  // Skip global auth for routes that handle their own token verification
  if (req.path.startsWith('/auth') || req.path.startsWith('/health')) {
    return next();
  }
  // Document file proxy — token is verified via ?token= query param inside the controller
  // (img/iframe elements cannot send Authorization headers)
  if (/^\/documents\/[^/]+\/file/.test(req.path)) {
    return next();
  }
  return authenticate(req, res, () => {
    checkRoleAccess(req, res, () => {
      tenantMiddleware(req, res, () => {
        branchScopeMiddleware(req, res, next);
      });
    });
  });
});

app.use('/api/v1', globalRouter);
app.use('/api/admin', authenticate, checkRoleAccess, adminRouter);
app.use('/api/events', authenticate, checkRoleAccess, tenantMiddleware, eventRoutes);

// ─── FALLBACK FOR UNKNOWN ROUTES ─────────────────────────────────────────────
app.all('*', (req, res, next) => {
  const error = new Error(`Resource ${req.originalUrl} not found on this server`);
  error.statusCode = 404;
  error.status = 'fail';
  next(error);
});

// ─── GLOBAL ERROR HANDLER MIDDLEWARE ─────────────────────────────────────────
app.use(errorMiddleware);

export default app;


