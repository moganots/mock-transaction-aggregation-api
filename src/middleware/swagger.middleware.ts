// src/config/swagger-wrapper.ts
import swaggerJSDoc from "swagger-jsdoc";
import { environment } from "../config/environment";

const description = environment.app.description || "Production-grade Transaction Aggregation RESTful API";
const author = environment.app.author || { name: "Thabang Mogano", email: "thabang.mogano@gmail.com" };
const version = environment.app.version || "1.0.0";
// Intercept and silence specific deprecation warnings
const originalWarn = console.warn;
console.warn = function (...args: any[]) {
  const warningText = args[0]?.toString() || "";

  // Filter out z-schema and lodash deprecation warnings
  if (
    warningText.includes("z-schema") ||
    warningText.includes("lodash.get") ||
    warningText.includes("lodash.isequal")
  ) {
    return; // Silence the warning
  }

  // Allow other warnings through
  originalWarn.apply(console, args);
};

// Options for swagger-jsdoc
const options: swaggerJSDoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: `${description}`,
      version,
      description: `${description}`,
      contact: {
        name: `${author.name}`,
        email: `${author.email}`,
      },
    },
    servers: [
      {
        url: "/api",
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
    tags: [
      { name: "Authentication", description: "Authentication operations" },
      { name: "Transactions", description: "Transaction operations" },
      { name: "Aggregations", description: "Data aggregation operations" },
    ],
  },
  // Path to the API docs - limited to field-application and auth modules
  apis: [
    "src/routes/*.ts",
  ],
};

// Initialize swagger-jsdoc
const SwaggerMiddleware = swaggerJSDoc(options);

// Restore original console.warn
console.warn = originalWarn;

export default SwaggerMiddleware;
