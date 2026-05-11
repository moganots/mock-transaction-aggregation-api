import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { environment } from "../config/environment";
import { JwtPayload } from "../types";
import { ResponseHandler } from "../utils/response";
import logger from "../utils/logger";

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Middleware class for JWT authentication handling
 * Provides methods to verify and validate access tokens
 */
export class AuthMiddleware {
  /**
   * Verifies JWT token and attaches user payload to request
   * @param req - Express request object
   * @param res - Express response object
   * @param next - Next middleware function
   */
  static authenticate(req: Request, res: Response, next: NextFunction): void {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        ResponseHandler.error(res, "No authorization token provided", 401);
        return;
      }

      const parts = authHeader.split(" ");

      if (parts.length !== 2) {
        ResponseHandler.error(res, "Token error", 401);
        return;
      }

      const [scheme, token] = parts;

      if (!/^Bearer$/i.test(scheme)) {
        ResponseHandler.error(res, "Token malformatted", 401);
        return;
      }

      const decoded = jwt.verify(token, environment.jwt.secret) as JwtPayload;
      req.user = decoded;
      next();
    } catch (error) {
      logger.error("Authentication error:", error);
      if (error instanceof jwt.TokenExpiredError) {
        ResponseHandler.error(res, "Token expired", 401);
      } else if (error instanceof jwt.JsonWebTokenError) {
        ResponseHandler.error(res, "Invalid token", 401);
      } else {
        ResponseHandler.error(res, "Authentication failed", 500);
      }
    }
  }

  /**
   * Optional authentication that doesn't require valid token
   * @param req - Express request object
   * @param res - Express response object
   * @param next - Next middleware function
   */
  static optionalAuth(req: Request, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      next();
      return;
    }

    AuthMiddleware.authenticate(req, res, next);
  }
}
