import { Request, Response } from "express";
import { TransactionService } from "../services/transaction.service";
import { ResponseHandler } from "../utils/response";
import logger from "../utils/logger";
import { AggregationQuery } from "../types";

/**
 * Controller for transaction aggregation and analytics endpoints.
 * Handles summary stats, trends, and custom aggregation queries.
 */
export class AggregationController {
  constructor(private transactionService: TransactionService) {}

  /**
   * Processes custom transaction aggregation with filters.
   * Supports date ranges, categories, sources, and grouping.
   */
  getAggregation = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ResponseHandler.error(res, "User not authenticated", 401);
        return;
      }

      const query: AggregationQuery = {
        userId,
        startDate: req.query.startDate
          ? new Date(req.query.startDate as string)
          : undefined,
        endDate: req.query.endDate
          ? new Date(req.query.endDate as string)
          : undefined,
        categories: req.query.categories
          ? (req.query.categories as string).split(",")
          : undefined,
        sources: req.query.sources
          ? (req.query.sources as string).split(",")
          : undefined,
        groupBy: req.query.groupBy as AggregationQuery["groupBy"],
        type: req.query.type as "credit" | "debit" | undefined,
        minAmount: req.query.minAmount
          ? parseFloat(req.query.minAmount as string)
          : undefined,
        maxAmount: req.query.maxAmount
          ? parseFloat(req.query.maxAmount as string)
          : undefined,
      };

      const result = await this.transactionService.aggregateTransactions(query);
      ResponseHandler.success(
        res,
        result,
        "Aggregation completed successfully",
      );
    } catch (error: any) {
      logger.error("Aggregation error:", error);
      ResponseHandler.error(res, error.message, 500);
    }
  };

  /**
   * Retrieves month-over-month financial summary.
   * Compares current vs previous month with overall stats.
   */
  getSummary = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ResponseHandler.error(res, "User not authenticated", 401);
        return;
      }

      const transactions =
        await this.transactionService.getUserTransactions(userId);

      const currentDate = new Date();
      const currentMonthStart = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1,
      );
      const previousMonthStart = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 1,
        1,
      );
      const previousMonthEnd = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        0,
      );

      // Current month transactions
      const currentMonthTransactions = transactions.filter(
        (t) => t.transactionDate >= currentMonthStart,
      );

      // Previous month transactions
      const previousMonthTransactions = transactions.filter(
        (t) =>
          t.transactionDate >= previousMonthStart &&
          t.transactionDate <= previousMonthEnd,
      );

      const summary = {
        currentMonth: {
          totalCredits: currentMonthTransactions
            .filter((t) => t.type === "credit")
            .reduce((sum, t) => sum + Math.abs(t.amount), 0),
          totalDebits: currentMonthTransactions
            .filter((t) => t.type === "debit")
            .reduce((sum, t) => sum + Math.abs(t.amount), 0),
          transactionCount: currentMonthTransactions.length,
          netAmount: currentMonthTransactions.reduce(
            (sum, t) =>
              sum +
              (t.type === "credit" ? Math.abs(t.amount) : -Math.abs(t.amount)),
            0,
          ),
        },
        previousMonth: {
          totalCredits: previousMonthTransactions
            .filter((t) => t.type === "credit")
            .reduce((sum, t) => sum + Math.abs(t.amount), 0),
          totalDebits: previousMonthTransactions
            .filter((t) => t.type === "debit")
            .reduce((sum, t) => sum + Math.abs(t.amount), 0),
          transactionCount: previousMonthTransactions.length,
          netAmount: previousMonthTransactions.reduce(
            (sum, t) =>
              sum +
              (t.type === "credit" ? Math.abs(t.amount) : -Math.abs(t.amount)),
            0,
          ),
        },
        monthOverMonth: {
          creditChange:
            currentMonthTransactions
              .filter((t) => t.type === "credit")
              .reduce((sum, t) => sum + Math.abs(t.amount), 0) -
            previousMonthTransactions
              .filter((t) => t.type === "credit")
              .reduce((sum, t) => sum + Math.abs(t.amount), 0),
          debitChange:
            currentMonthTransactions
              .filter((t) => t.type === "debit")
              .reduce((sum, t) => sum + Math.abs(t.amount), 0) -
            previousMonthTransactions
              .filter((t) => t.type === "debit")
              .reduce((sum, t) => sum + Math.abs(t.amount), 0),
          transactionCountChange:
            currentMonthTransactions.length - previousMonthTransactions.length,
        },
        overallStats: {
          totalTransactions: transactions.length,
          averageTransactionAmount:
            transactions.length > 0
              ? transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0) /
                transactions.length
              : 0,
          topCategories: await this.transactionService
            .aggregateTransactions({
              userId,
            })
            .then((result) => result.categories.slice(0, 5)),
        },
      };

      ResponseHandler.success(res, summary, "Summary retrieved successfully");
    } catch (error: any) {
      logger.error("Summary error:", error);
      ResponseHandler.error(res, error.message, 500);
    }
  };

  /**
   * Retrieves monthly trend analysis over specified period.
   * Defaults to 6 months of aggregated transaction data.
   */
  getTrends = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ResponseHandler.error(res, "User not authenticated", 401);
        return;
      }

      const months = parseInt(req.query.months as string) || 6;
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - months);

      const query: AggregationQuery = {
        userId,
        startDate,
        groupBy: "month",
      };

      const result = await this.transactionService.aggregateTransactions(query);
      ResponseHandler.success(
        res,
        result.trends,
        "Trends retrieved successfully",
      );
    } catch (error: any) {
      logger.error("Trends error:", error);
      ResponseHandler.error(res, error.message, 500);
    }
  };
}
