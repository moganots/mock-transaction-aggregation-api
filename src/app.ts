import "reflect-metadata";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { environment } from "./config/environment";
import routes from "./routes";
import logger from "./utils/logger";
import { RateLimiter } from "./middleware/rate-limiter.middleware";
import SwaggerMiddleware from "./middleware/swagger.middleware";

class App {
  public app: express.Application;
  private readonly version = "1.0.0"; // Centralized version constant

  constructor() {
    this.app = express();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    this.app.use(helmet());
    this.app.use(cors(environment.cors));
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    RateLimiter.initialize();
    this.app.use(RateLimiter.middleware);

    this.setupSwagger();
    this.logRequests();
  }

  private setupSwagger(): void {
    this.app.use(
      "/swagger",
      swaggerUi.serve,
      swaggerUi.setup(SwaggerMiddleware, {
        explorer: true,
        customCss: ".swagger-ui .topbar { display: none }",
        customSiteTitle: `${environment.app.description} BCM API (${environment.app.version})`,
        swaggerOptions: {
          docExpansion: "none",
          filter: true,
          showRequestDuration: true,
        },
      }),
    );

    this.app.get("/api-docs.json", (_req: Request, res: Response) => {
      res.setHeader("Content-Type", "application/json");
      res.send(SwaggerMiddleware);
    });
  }

  private logRequests(): void {
    this.app.use((req: Request, _res: Response, next: NextFunction) => {
      logger.info(`${req.method} ${req.url}`, {
        ip: req.ip,
        userAgent: req.get("user-agent"),
      });
      next();
    });
  }

  private initializeRoutes(): void {
    this.app.use(`/api/v1`, routes);
    this.app.use(this.handleNotFound);
  }

  private printRoutes(stack: any, prefix = "") {
    stack.forEach((layer: any) => {
      if (layer.route) {
        // Simple route
        const methods = Object.keys(layer.route.methods)
          .join(",")
          .toUpperCase();
        console.log(`${methods} ${prefix}${layer.route.path}`);
      } else if (layer.name === "router" && layer.handle.stack) {
        // Nested router
        const newPrefix =
          prefix +
          layer.regexp.source
            .replace("\\/?(?=\\/|$)", "")
            .replace("^", "")
            .replace("\\/", "/");
        this.printRoutes(layer.handle.stack, newPrefix);
      }
    });
  }

  private handleNotFound(_req: Request, res: Response): void {
    res.status(404).json({
      success: false,
      error: "Route not found",
      metadata: {
        timestamp: new Date().toISOString(),
        version: environment.app.version || "1.0.0",
      },
    });
  }

  private initializeErrorHandling(): void {
    this.app.use(this.errorHandler);
  }

  private errorHandler(
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ): void {
    logger.error("Unhandled error:", err);
    res.status(500).json({
      success: false,
      error:
        environment.app.env === "production"
          ? "Internal server error"
          : err.message,
      metadata: {
        timestamp: new Date().toISOString(),
        version: this.version,
      },
    });
  }

  public listen(): void {
    const server = this.app.listen(environment.api.port, () => {
      logger.info(
        `Server running on port ${environment.api.port} in ${environment.app.env} mode`,
      );
    });

    process.on("SIGTERM", () => {
      logger.info("SIGTERM received. Shutting down gracefully...");
      server.close(() => {
        logger.info("Server closed");
        RateLimiter.destroy();
        process.exit(0);
      });
    });
  }
}

const app = new App();
app.listen();

export default app.app;
