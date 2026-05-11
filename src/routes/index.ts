import { Router } from "express";
import { AuthService } from "../services/auth.service";
import { TransactionService } from "../services/transaction.service";
import { AuthController } from "../controllers/auth.controller";
import { TransactionController } from "../controllers/transaction.controller";
import { AggregationController } from "../controllers/aggregation.controller";
import { AuthMiddleware } from "../middleware/auth.middleware";
import { ValidationMiddleware } from "../middleware/validation.middleware";
import { AuthValidator } from "../validators/auth.validator";
import { TransactionValidator } from "../validators/transaction.validator";

const router = Router();

// Services
const authService = new AuthService();
const transactionService = new TransactionService(authService);

// Controllers
const authController = new AuthController(authService);
const transactionController = new TransactionController(transactionService);
const aggregationController = new AggregationController(transactionService);

// Health check
router.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Auth routes
router.post(
  "/auth/register",
  ValidationMiddleware.validate(AuthValidator.register),
  authController.register,
);
router.post(
  "/auth/login",
  ValidationMiddleware.validate(AuthValidator.login),
  authController.login,
);
router.get(
  "/auth/profile",
  AuthMiddleware.authenticate,
  authController.getProfile,
);

// Transaction routes
router.post(
  "/transactions",
  AuthMiddleware.authenticate,
  ValidationMiddleware.validate(TransactionValidator.create),
  transactionController.createTransaction,
);
router.get(
  "/transactions",
  AuthMiddleware.authenticate,
  ValidationMiddleware.validate(TransactionValidator.query),
  transactionController.getTransactions,
);
router.get(
  "/transactions/:id",
  AuthMiddleware.authenticate,
  transactionController.getTransactionById,
);

// Aggregation routes
router.get(
  "/aggregation",
  AuthMiddleware.authenticate,
  aggregationController.getAggregation,
);
router.get(
  "/aggregation/summary",
  AuthMiddleware.authenticate,
  aggregationController.getSummary,
);
router.get(
  "/aggregation/trends",
  AuthMiddleware.authenticate,
  aggregationController.getTrends,
);

export default router;
