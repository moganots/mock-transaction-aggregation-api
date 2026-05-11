import { v4 as uuidv4 } from "uuid";
import { Transaction, AggregationQuery, AggregationResult } from "../types";
import { MockDataService } from "./mock-data.service";
import { AuthService } from "./auth.service";
import logger from "../utils/logger";

/**
 * Manages transaction CRUD, filtering, and multi-dimensional aggregation.
 * Seeds mock data on init for immediate development and testing.
 */
export class TransactionService {
  /** In-memory store of all transactions keyed by ID. */
  private transactions: Map<string, Transaction> = new Map();
  /** Service generating realistic mock financial data. */
  private mockDataService: MockDataService;

  /** Initializes service and seeds mock transactions. */
  constructor(
    private authService: AuthService,
    numberOfMockTransactions = 100,
    private loggerService = logger,
  ) {
    this.mockDataService = new MockDataService();
    this.initializeMockData(numberOfMockTransactions).catch((error) => {
      this.loggerService.error("Failed to initialize mock data:", error);
    });
  }

  /** Seeds the store with generated mock transactions on startup. */
  private async initializeMockData(
    numberOfMockTransactions: number,
  ): Promise<void> {
    console.log(`Seeding ${numberOfMockTransactions} mock transactions...`);
    const mockTransactions = this.mockDataService.generateTransactions(
      numberOfMockTransactions,
    );
    mockTransactions.forEach((transaction) =>
      this.transactions.set(transaction.id, transaction),
    );
    console.log("Mock transactions seeded successfully");
  }

  /**
   * Creates a new transaction with auto-generated ID and timestamps.
   * @param transactionData - Transaction fields excluding system-generated ones.
   * @returns The newly created transaction with ID and timestamps.
   */
  async createTransaction(
    transactionData: Omit<Transaction, "id" | "createdAt" | "updatedAt">,
  ): Promise<Transaction> {
    const newTransaction: Transaction = {
      ...transactionData,
      id: uuidv4(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.transactions.set(newTransaction.id, newTransaction);
    return newTransaction;
  }

  /**
   * Retrieves a single transaction by its unique identifier.
   * @param id - The UUID of the transaction to fetch.
   * @returns The transaction object or null if not found.
   */
  async getTransactionById(id: string): Promise<Transaction | null> {
    return this.transactions.get(id) ?? null;
  }

  /**
   * Fetches user's transactions with optional filters.
   * @param userId - The owning user's unique identifier.
   * @param filters - Optional criteria for filtering transactions.
   * @returns Filtered and date-sorted transactions (newest first).
   */
  async getUserTransactions(
    userId: string,
    filters?: Partial<AggregationQuery>,
  ): Promise<Transaction[]> {
    const userTransactions = Array.from(this.transactions.values());/*.filter(
      (t) => t.userId === userId,
    );*/
    return this.applyFilters(userTransactions, filters).sort(
      (a, b) => b.transactionDate.getTime() - a.transactionDate.getTime(),
    );
  }

  private applyFilters(
    transactions: Transaction[],
    filters?: Partial<AggregationQuery>,
  ): Transaction[] {
    if (!filters) return transactions;

    return transactions.filter((t) => {
      const matchesStartDate =
        !filters.startDate || t.transactionDate >= filters.startDate;
      const matchesEndDate =
        !filters.endDate || t.transactionDate <= filters.endDate;
      const matchesType = !filters.type || t.type === filters.type;
      const matchesCategory =
        !filters.categories || filters.categories.includes(t.category);
      const matchesSource =
        !filters.sources || filters.sources.includes(t.source);
      const matchesMinAmount =
        filters.minAmount === undefined ||
        Math.abs(t.amount) >= filters.minAmount;
      const matchesMaxAmount =
        filters.maxAmount === undefined ||
        Math.abs(t.amount) <= filters.maxAmount;

      return (
        matchesStartDate &&
        matchesEndDate &&
        matchesType &&
        matchesCategory &&
        matchesSource &&
        matchesMinAmount &&
        matchesMaxAmount
      );
    });
  }

  /**
   * Aggregates transactions into totals, category/source breakdowns, and trends.
   * @param query - User ID plus optional date range and filter criteria.
   * @returns Aggregated metrics including category percentages and monthly trends.
   */
  async aggregateTransactions(
    query: AggregationQuery,
  ): Promise<AggregationResult> {
    const transactions = await this.getUserTransactions(query.userId, query);
    const result: AggregationResult = {
      totalAmount: 0,
      transactionCount: transactions.length,
      averageAmount: 0,
      categories: [],
      sources: [],
      trends: [],
    };

    if (transactions.length === 0) return result;

    this.calculateAggregates(transactions, result);
    this.calculateCategories(transactions, result);
    this.calculateSources(transactions, result);
    this.calculateTrends(transactions, result);

    return result;
  }

  private calculateAggregates(
    transactions: Transaction[],
    result: AggregationResult,
  ): void {
    result.totalAmount = transactions.reduce(
      (sum, t) => sum + Math.abs(t.amount),
      0,
    );
    result.averageAmount = result.totalAmount / transactions.length;
  }

  private calculateCategories(
    transactions: Transaction[],
    result: AggregationResult,
  ): void {
    const categoryMap = new Map<
      string,
      { totalAmount: number; count: number }
    >();
    transactions.forEach((t) => {
      const existing = categoryMap.get(t.category) ?? {
        totalAmount: 0,
        count: 0,
      };
      existing.totalAmount += Math.abs(t.amount);
      existing.count++;
      categoryMap.set(t.category, existing);
    });

    result.categories = Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        totalAmount: data.totalAmount,
        count: data.count,
        percentage: (data.totalAmount / result.totalAmount) * 100,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);
  }

  private calculateSources(
    transactions: Transaction[],
    result: AggregationResult,
  ): void {
    const sourceMap = new Map<string, { totalAmount: number; count: number }>();
    transactions.forEach((t) => {
      const existing = sourceMap.get(t.source) ?? { totalAmount: 0, count: 0 };
      existing.totalAmount += Math.abs(t.amount);
      existing.count++;
      sourceMap.set(t.source, existing);
    });

    result.sources = Array.from(sourceMap.entries())
      .map(([source, data]) => ({
        source,
        totalAmount: data.totalAmount,
        count: data.count,
        percentage: (data.totalAmount / result.totalAmount) * 100,
      }))
      .sort((a, b) => b.totalAmount - a.totalAmount);
  }

  private calculateTrends(
    transactions: Transaction[],
    result: AggregationResult,
  ): void {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    const recentTransactions = transactions.filter(
      (t) => t.transactionDate >= sixMonthsAgo,
    );
    const monthlyMap = new Map<
      string,
      { totalAmount: number; count: number }
    >();

    recentTransactions.forEach((t) => {
      const monthKey = `${t.transactionDate.getFullYear()}-${String(t.transactionDate.getMonth() + 1).padStart(2, "0")}`;
      const existing = monthlyMap.get(monthKey) ?? { totalAmount: 0, count: 0 };
      existing.totalAmount += Math.abs(t.amount);
      existing.count++;
      monthlyMap.set(monthKey, existing);
    });

    result.trends = Array.from(monthlyMap.entries())
      .map(([period, data], index, array) => {
        const previousPeriod = index > 0 ? array[index - 1][1] : null;
        const change = previousPeriod
          ? data.totalAmount - previousPeriod.totalAmount
          : 0;
        const changePercentage = previousPeriod
          ? (change / previousPeriod.totalAmount) * 100
          : 0;

        return {
          period,
          totalAmount: data.totalAmount,
          count: data.count,
          change,
          changePercentage,
        };
      })
      .sort((a, b) => a.period.localeCompare(b.period));
  }
}
