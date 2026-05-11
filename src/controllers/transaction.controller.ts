import { Request, Response } from "express";
import { TransactionService } from "../services/transaction.service";
import { ResponseHandler } from "../utils/response";
import logger from "../utils/logger";

export class TransactionController {
  constructor(private transactionService: TransactionService) {}

  createTransaction = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ResponseHandler.error(res, "User not authenticated", 401);
        return;
      }

      const transaction = await this.transactionService.createTransaction({
        ...req.body,
        userId,
      });

      ResponseHandler.success(
        res,
        transaction,
        "Transaction created successfully",
        201,
      );
    } catch (error: any) {
      logger.error("Create transaction error:", error);
      ResponseHandler.error(res, error.message, 500);
    }
  };

  getTransactions = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ResponseHandler.error(res, "User not authenticated", 401);
        return;
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const startDate = req.query.startDate
        ? new Date(req.query.startDate as string)
        : undefined;
      const endDate = req.query.endDate
        ? new Date(req.query.endDate as string)
        : undefined;
      const type = req.query.type as "credit" | "debit" | undefined;
      const categories = req.query.categories
        ? (req.query.categories as string).split(",")
        : undefined;
      const sources = req.query.sources
        ? (req.query.sources as string).split(",")
        : undefined;

      const transactions = await this.transactionService.getUserTransactions(
        userId,
        {
          startDate,
          endDate,
          type,
          categories,
          sources,
        },
      );

      const total = transactions.length;
      const startIndex = (page - 1) * limit;
      const endIndex = page * limit;
      const paginatedTransactions = transactions.slice(startIndex, endIndex);

      ResponseHandler.paginated(
        res,
        paginatedTransactions,
        total,
        page,
        limit,
        "Transactions retrieved successfully",
      );
    } catch (error: any) {
      logger.error("Get transactions error:", error);
      ResponseHandler.error(res, error.message, 500);
    }
  };

  getTransactionById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;
      const transaction = await this.transactionService.getTransactionById(
        id.toString(),
      );

      if (!transaction) {
        ResponseHandler.error(res, "Transaction not found", 404);
        return;
      }

      // Verify ownership
      if (transaction.userId !== req.user?.userId) {
        ResponseHandler.error(res, "Unauthorized access to transaction", 403);
        return;
      }

      ResponseHandler.success(
        res,
        transaction,
        "Transaction retrieved successfully",
      );
    } catch (error: any) {
      logger.error("Get transaction by id error:", error);
      ResponseHandler.error(res, error.message, 500);
    }
  };
}
