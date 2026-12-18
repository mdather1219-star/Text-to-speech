import type { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 15;

interface RateEntry {
  timestamps: number[];
}

const ipHits = new Map<string, RateEntry>();

// Periodically prune stale IP entries to keep memory bounded
const pruneTimer = setInterval(() => {
  const cutoff = Date.now() - WINDOW_MS;
  for (const [ip, entry] of ipHits.entries()) {
    const recent = entry.timestamps.filter((t) => t > cutoff);
    if (recent.length === 0) {
      ipHits.delete(ip);
    } else {
      entry.timestamps = recent;
    }
  }
}, WINDOW_MS);
pruneTimer.unref();

export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
}

export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const appUrl = process.env.APP_URL?.replace(/\/+$/, '');
  const hostHeader = req.get('x-forwarded-host') || req.get('host');

  let allowedOrigin: string | null = null;

  if (origin) {
    const normalizedOrigin = origin.replace(/\/+$/, '');
    const isLocalDev =
      normalizedOrigin === 'http://localhost:3000' ||
      normalizedOrigin === 'http://127.0.0.1:3000';
    const isAppUrl = Boolean(appUrl && normalizedOrigin === appUrl);
    const isSameHost = Boolean(
      hostHeader &&
        (normalizedOrigin === `https://${hostHeader}` || normalizedOrigin === `http://${hostHeader}`)
    );

    if (isLocalDev || isAppUrl || isSameHost) {
      allowedOrigin = origin;
    }
  }

  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }

  if (req.method === 'OPTIONS') {
    if (origin && !allowedOrigin) {
      res.status(403).json({ success: false, error: 'Origin not allowed by CORS policy.' });
      return;
    }
    res.status(204).end();
    return;
  }

  next();
}

export function requireJsonContentType(req: Request, res: Response, next: NextFunction): void {
  if (!req.is('application/json')) {
    res.status(400).json({
      success: false,
      error: 'Invalid Content-Type header. Expected application/json.',
    });
    return;
  }
  next();
}

export function ttsRateLimiter(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const cutoff = now - WINDOW_MS;

  const entry = ipHits.get(ip) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

  if (entry.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = entry.timestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      success: false,
      error: `Too many speech generation requests. Please wait ${retryAfterSeconds} seconds before trying again.`,
      retryAfterSeconds,
    });
    return;
  }

  entry.timestamps.push(now);
  ipHits.set(ip, entry);
  next();
}
