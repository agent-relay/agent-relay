/**
 * Security middleware for the Claudius A2A Bridge.
 *
 * - Rate limiting (per-IP and per-token)
 * - Request size limits
 * - Daily request caps
 * - Input sanitization
 * - Kill switch
 */

import type { Request, Response, NextFunction } from 'express';

// ── Configuration ──────────────────────────────────────────

export interface SecurityConfig {
  /** Max requests per IP per window (default: 10) */
  rateLimit?: number;

  /** Rate limit window in ms (default: 60_000 = 1 minute) */
  rateWindow?: number;

  /** Max requests per day across all callers (default: 500) */
  dailyCap?: number;

  /** Max request body size in bytes (default: 10KB) */
  maxBodySize?: number;

  /** Max message text length in characters (default: 5000) */
  maxMessageLength?: number;

  /** Enable/disable the bridge (kill switch) */
  enabled?: boolean;
}

// ── State ──────────────────────────────────────────────────

interface RateBucket {
  count: number;
  resetAt: number;
}

const ipBuckets = new Map<string, RateBucket>();
const tokenBuckets = new Map<string, RateBucket>();

let dailyCount = 0;
let dailyResetAt = nextMidnight();

function nextMidnight(): number {
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}

function resetDailyIfNeeded(): void {
  if (Date.now() >= dailyResetAt) {
    dailyCount = 0;
    dailyResetAt = nextMidnight();
  }
}

function checkBucket(
  buckets: Map<string, RateBucket>,
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterMs: number } {
  const now = Date.now();
  let bucket = buckets.get(key);

  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count++;

  if (bucket.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterMs: bucket.resetAt - now,
    };
  }

  return {
    allowed: true,
    remaining: limit - bucket.count,
    retryAfterMs: 0,
  };
}

// Clean up stale buckets periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of ipBuckets) {
    if (now >= bucket.resetAt) ipBuckets.delete(key);
  }
  for (const [key, bucket] of tokenBuckets) {
    if (now >= bucket.resetAt) tokenBuckets.delete(key);
  }
}, 60_000);

// ── Middleware ──────────────────────────────────────────────

/**
 * Create security middleware for Express.
 */
export function createSecurityMiddleware(config: SecurityConfig = {}) {
  const {
    rateLimit = 10,
    rateWindow = 60_000,
    dailyCap = 500,
    maxBodySize = 10_240,
    maxMessageLength = 5_000,
  } = config;

  let enabled = config.enabled ?? true;

  const middleware = (req: Request, res: Response, next: NextFunction): void => {
    // Allow Agent Card, health, and admin endpoints — always bypass security
    if (
      req.path === '/.well-known/agent-card.json' ||
      req.path === '/agent-card' ||
      req.path === '/health' ||
      req.path.startsWith('/admin/')
    ) {
      return next();
    }

    // Kill switch
    if (!enabled) {
      res.status(503).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Service temporarily disabled' },
      });
      return;
    }

    // Request size check
    const contentLength = parseInt(req.headers['content-length'] || '0');
    if (contentLength > maxBodySize) {
      res.status(413).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: `Request too large (max ${maxBodySize} bytes)` },
      });
      return;
    }

    // Daily cap
    resetDailyIfNeeded();
    if (dailyCount >= dailyCap) {
      res.status(429).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Daily request limit reached. Try again tomorrow.' },
      });
      return;
    }

    // IP rate limiting
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const ipCheck = checkBucket(ipBuckets, ip, rateLimit, rateWindow);

    if (!ipCheck.allowed) {
      res.setHeader('Retry-After', Math.ceil(ipCheck.retryAfterMs / 1000));
      res.status(429).json({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: `Rate limited. Max ${rateLimit} requests per ${rateWindow / 1000}s. Retry after ${Math.ceil(ipCheck.retryAfterMs / 1000)}s.`,
        },
      });
      return;
    }

    // Token rate limiting (if auth header present)
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.replace(/^Bearer\s+/i, '').slice(0, 16); // Use prefix as key
      const tokenCheck = checkBucket(tokenBuckets, token, rateLimit * 2, rateWindow);

      if (!tokenCheck.allowed) {
        res.setHeader('Retry-After', Math.ceil(tokenCheck.retryAfterMs / 1000));
        res.status(429).json({
          jsonrpc: '2.0',
          error: { code: -32000, message: 'Token rate limited. Slow down.' },
        });
        return;
      }
    }

    // Message length check (for A2A endpoints)
    if (req.body?.params?.message?.parts) {
      const parts = req.body.params.message.parts;
      for (const part of parts) {
        if (part.kind === 'text' && part.text && part.text.length > maxMessageLength) {
          res.status(400).json({
            jsonrpc: '2.0',
            error: {
              code: -32000,
              message: `Message too long (max ${maxMessageLength} characters)`,
            },
          });
          return;
        }
      }
    }

    // Increment daily counter
    dailyCount++;

    // Add rate limit headers
    res.setHeader('X-RateLimit-Limit', rateLimit);
    res.setHeader('X-RateLimit-Remaining', ipCheck.remaining);
    res.setHeader('X-Daily-Remaining', dailyCap - dailyCount);

    next();
  };

  // Control functions
  return {
    middleware,

    /** Kill switch — disable all A2A endpoints */
    disable: () => { enabled = false; },

    /** Re-enable the bridge */
    enable: () => { enabled = true; },

    /** Get current stats */
    stats: () => {
      resetDailyIfNeeded();
      return {
        enabled,
        dailyCount,
        dailyCap,
        dailyRemaining: dailyCap - dailyCount,
        dailyResetsAt: new Date(dailyResetAt).toISOString(),
        activeIpBuckets: ipBuckets.size,
        activeTokenBuckets: tokenBuckets.size,
      };
    },
  };
}
