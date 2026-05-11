import { Request, Response, NextFunction } from "express";
import { environment } from "../config/environment";
import { ResponseHandler } from "../utils/response";

/** IP-based rate limit tracking entry */
interface RateLimitEntry {
  count: number; // Requests made in current window
  resetTime: number; // Timestamp when window resets (ms)
}

/** In-memory rate limiter for request throttling */
export class RateLimiter {
  /** Stores IP→rate limit data for active windows */
  private static store: Map<string, RateLimitEntry> = new Map();

  /** Timer reference for periodic store cleanup */
  private static cleanupInterval: NodeJS.Timeout;

  /** Starts periodic cleanup of expired rate limit entries */
  static initialize(): void {
    // Clean up expired entries every minute
    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      this.store.forEach((entry, key) => {
        if (entry.resetTime <= now) {
          this.store.delete(key);
        }
      });
    }, 60000);
  }

  /** Express middleware that enforces rate limits per client IP */
  static middleware(req: Request, res: Response, next: NextFunction): void {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const windowMs = environment.rateLimit.windowMs;
    const maxRequests = environment.rateLimit.max;

    let entry = RateLimiter.store.get(clientIp);

    // Create new window if none exists or current window expired
    if (!entry || entry.resetTime <= now) {
      entry = {
        count: 0,
        resetTime: now + windowMs,
      };
      RateLimiter.store.set(clientIp, entry);
    }

    entry.count++;

    // Set rate limit headers
    res.setHeader("X-RateLimit-Limit", maxRequests);
    res.setHeader(
      "X-RateLimit-Remaining",
      Math.max(0, maxRequests - entry.count),
    );
    res.setHeader("X-RateLimit-Reset", entry.resetTime);

    // Reject request if rate limit exceeded
    if (entry.count > maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      res.setHeader("Retry-After", retryAfter);
      ResponseHandler.error(
        res,
        "Too many requests, please try again later",
        429,
      );
      return;
    }

    next();
  }

  /** Stops the cleanup interval and releases resources */
  static destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}
