import { config } from "dotenv";
import { name, description, author, version } from "./../../package.json";
import { appendPaths } from "../utils/http";

// Load environment variables from .env file
config();

/**
 * Centralized environment configuration
 * Loads values with fallbacks for different modules
 */
export const environment = {
  // Core application metadata and runtime environment
  app: {
    env: process.env.NODE_ENV || "development", // Runtime env (dev/prod/test)
    name: name || "Mock Transaction Aggregation API", // App name from package.json
    description: description || "A mock API for aggregating transaction data",
    author: author || {
      name: "Thabang Mogano",
      email: "thabang.mogano@gmail.com",
    },
    version: version || "1.0.0", // Semantic version
  },

  // HTTP server and routing configuration
  api: {
    protocol: process.env.API_PROTOCOL || "http", // http/https scheme
    host: process.env.API_HOST || "localhost", // Server hostname/IP
    port: process.env.API_PORT || "3000", // Listening port
    baseUrl: process.env.API_BASE_URL || "api", // Root path segment
    version: process.env.API_VERSION || "v1", // API version segment
    // Combined path: /api/v1
    basePath:
      appendPaths(
        process.env.API_BASE_URL || "api",
        process.env.API_VERSION || "v1",
      ) || "/api/v1",
  },

  // JWT authentication settings
  jwt: {
    secret: process.env.JWT_SECRET || "your-secret-key-change-in-production", // Signing key
    expiresIn: process.env.JWT_EXPIRES_IN || "24h", // Access token TTL
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d", // Refresh token TTL
  },

  // Cross-Origin Resource Sharing settings
  cors: {
    origin: process.env.CORS_ORIGIN || "*", // Allowed frontend origins
    credentials: true, // Allow cookies/auth headers
  },

  // Rate limiting to prevent abuse
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || "900000", 10), // 15min time window
    max: parseInt(process.env.RATE_LIMIT_MAX || "100", 10), // Max requests/window
  },

  // File upload constraints
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || "5242880", 10), // 5MB size limit
    allowedMimes: ["image/jpeg", "image/png", "application/pdf", "text/csv"], // Allowed types
  },

  // Application logging configuration
  logging: {
    level: process.env.LOG_LEVEL || "info", // Log severity (debug/info/error)
    file: process.env.LOG_FILE || "logs/app.log", // Log file destination
  },
};
