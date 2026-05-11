import { TransactionService } from "./transaction.service";
import { Transaction, AggregationQuery } from "../types";

/**
 * Advanced analytics service for transaction patterns, spending insights, and forecasts.
 * Extends basic aggregation with anomaly detection and predictive analysis.
 */
export class AggregationService {
  private transactionService: TransactionService;

  constructor(transactionService: TransactionService) {
    this.transactionService = transactionService;
  }

  async detectAnomalies(
    userId: string,
  ): Promise<Array<Transaction & { isAnomaly: boolean; deviation: number }>> {
    const transactions =
      await this.transactionService.getUserTransactions(userId);
    if (transactions.length < 10) return [];

    const amounts = transactions.map((t) => Math.abs(t.amount));
    const mean = this.calculateMean(amounts);
    const stdDev = this.calculateStandardDeviation(amounts, mean);
    const threshold = mean + 2 * stdDev;

    return transactions
      .filter((t) => Math.abs(t.amount) > threshold)
      .map((t) => ({
        ...t,
        isAnomaly: true,
        deviation: (Math.abs(t.amount) - mean) / stdDev,
      }));
  }

  async getSpendingVelocity(userId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const transactions = await this.transactionService.getUserTransactions(
      userId,
      { startDate, type: "debit" },
    );
    const totalSpent = transactions.reduce(
      (sum, t) => sum + Math.abs(t.amount),
      0,
    );
    const activeDays = new Set(
      transactions.map((t) => t.transactionDate.toDateString()),
    ).size;

    return {
      totalSpent,
      dailyAverage: totalSpent / days,
      weeklyAverage: (totalSpent / days) * 7,
      monthlyEstimate: (totalSpent / days) * 30,
      activeDays,
      transactionFrequency: transactions.length / activeDays || 0,
    };
  }

  async comparePeriods(userId: string) {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const currentMonth = await this.transactionService.getUserTransactions(
      userId,
      { startDate: currentMonthStart },
    );
    const lastMonth = await this.transactionService.getUserTransactions(
      userId,
      { startDate: lastMonthStart, endDate: lastMonthEnd },
    );

    const currentSpending = this.calculateTotalSpending(currentMonth);
    const lastSpending = this.calculateTotalSpending(lastMonth);

    return {
      currentMonth: {
        spending: currentSpending,
        transactionCount: currentMonth.length,
      },
      lastMonth: { spending: lastSpending, transactionCount: lastMonth.length },
      variance: this.calculateVariance(currentSpending, lastSpending),
    };
  }

  async findRecurringTransactions(userId: string) {
    const transactions =
      await this.transactionService.getUserTransactions(userId);
    const patterns = this.groupTransactionsByPattern(transactions);

    return this.extractRecurringPatterns(patterns);
  }

  async generateBudgetRecommendations(userId: string) {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const query: AggregationQuery = {
      userId,
      startDate: sixMonthsAgo,
      type: "debit",
    };
    const aggregation =
      await this.transactionService.aggregateTransactions(query);
    const monthlyAverage = aggregation.totalAmount / 6;

    return aggregation.categories.map((cat) => ({
      category: cat.category,
      monthlyAverage: cat.totalAmount / 6,
      recommendedBudget: (cat.totalAmount / 6) * 0.9,
      bufferAmount: (cat.totalAmount / 6) * 0.1,
      percentageOfTotal: cat.percentage,
      alert: cat.totalAmount / 6 > monthlyAverage * 0.3,
    }));
  }

  async forecastSpending(userId: string) {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const transactions = await this.transactionService.getUserTransactions(
      userId,
      { startDate: sixMonthsAgo, type: "debit" },
    );
    const monthlyTotals = this.calculateMonthlyTotals(transactions);

    if (monthlyTotals.size < 2) {
      return {
        prediction: Array.from(monthlyTotals.values()).pop() || 0,
        confidence: 0,
      };
    }

    const { slope, intercept, stdError } =
      this.calculateLinearRegression(monthlyTotals);
    const prediction = intercept + slope * monthlyTotals.size;

    return {
      predictedSpending: Math.max(0, prediction),
      confidenceInterval: {
        lower: Math.max(0, prediction - 2 * stdError),
        upper: prediction + 2 * stdError,
      },
      trend: slope > 0 ? "increasing" : slope < 0 ? "decreasing" : "stable",
      confidence: Math.min(
        100,
        Math.max(
          0,
          100 -
            (stdError /
              (Array.from(monthlyTotals.values()).reduce(
                (sum, val) => sum + val,
                0,
              ) /
                monthlyTotals.size)) *
              100,
        ),
      ),
    };
  }

  async getFinancialHealthScore(userId: string) {
    const [velocity, comparison, anomalies] = await Promise.all([
      this.getSpendingVelocity(userId),
      this.comparePeriods(userId),
      this.detectAnomalies(userId),
    ]);

    let score = 100;
    score = this.adjustScoreForComparison(score, comparison);
    score = this.adjustScoreForAnomalies(score, anomalies);
    score = this.adjustScoreForTransactionFrequency(score, velocity);

    return {
      score: Math.max(0, score),
      rating: this.getHealthRating(score),
      factors: {
        spendingVelocity: velocity,
        periodComparison: comparison.variance,
        anomalyCount: anomalies.length,
      },
      recommendations: this.getRecommendations(score, comparison, anomalies),
    };
  }

  private calculateMean(amounts: number[]): number {
    return amounts.reduce((sum, a) => sum + a, 0) / amounts.length;
  }

  private calculateStandardDeviation(amounts: number[], mean: number): number {
    const variance =
      amounts.reduce((sum, a) => sum + Math.pow(a - mean, 2), 0) /
      amounts.length;
    return Math.sqrt(variance);
  }

  private calculateTotalSpending(transactions: Transaction[]): number {
    return transactions
      .filter((t) => t.type === "debit")
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  }

  private calculateVariance(currentSpending: number, lastSpending: number) {
    return {
      absolute: currentSpending - lastSpending,
      percentage: lastSpending
        ? ((currentSpending - lastSpending) / lastSpending) * 100
        : 0,
    };
  }

  private groupTransactionsByPattern(
    transactions: Transaction[],
  ): Map<string, Transaction[]> {
    const patterns = new Map<string, Transaction[]>();
    transactions.forEach((t) => {
      const key = `${t.description}-${Math.round(Math.abs(t.amount))}`;
      const group = patterns.get(key) || [];
      group.push(t);
      patterns.set(key, group);
    });
    return patterns;
  }

  private extractRecurringPatterns(
    patterns: Map<string, Transaction[]>,
  ): any[] {
    return Array.from(patterns.entries())
      .filter(([_, group]) => group.length >= 3)
      .map(([key, group]) => {
        const sorted = group.sort(
          (a, b) => a.transactionDate.getTime() - b.transactionDate.getTime(),
        );
        const avgInterval = this.calculateAverageInterval(sorted);
        return {
          description: group[0].description,
          amount: Math.abs(group[0].amount),
          occurrences: group.length,
          averageIntervalDays: Math.round(avgInterval),
          confidence: Math.min(100, group.length * 25),
          lastOccurrence: sorted[sorted.length - 1].transactionDate,
          nextPredicted: new Date(
            sorted[sorted.length - 1].transactionDate.getTime() +
              avgInterval * 24 * 60 * 60 * 1000,
          ),
        };
      });
  }

  private calculateAverageInterval(sorted: Transaction[]): number {
    const intervals = [];
    for (let i = 1; i < sorted.length; i++) {
      intervals.push(
        (sorted[i].transactionDate.getTime() -
          sorted[i - 1].transactionDate.getTime()) /
          (1000 * 60 * 60 * 24),
      );
    }
    return intervals.reduce((sum, i) => sum + i, 0) / intervals.length;
  }

  private calculateMonthlyTotals(
    transactions: Transaction[],
  ): Map<string, number> {
    const monthlyTotals = new Map<string, number>();
    transactions.forEach((t) => {
      const key = `${t.transactionDate.getFullYear()}-${String(t.transactionDate.getMonth() + 1).padStart(2, "0")}`;
      monthlyTotals.set(
        key,
        (monthlyTotals.get(key) || 0) + Math.abs(t.amount),
      );
    });
    return monthlyTotals;
  }

  private calculateLinearRegression(monthlyTotals: Map<string, number>) {
    const sortedMonths = Array.from(monthlyTotals.entries()).sort(([a], [b]) =>
      a.localeCompare(b),
    );
    const n = sortedMonths.length;
    const xMean = (n - 1) / 2;
    const yMean = sortedMonths.reduce((sum, [_, val]) => sum + val, 0) / n;

    let numerator = 0;
    let denominator = 0;
    sortedMonths.forEach(([_, y], x) => {
      numerator += (x - xMean) * (y - yMean);
      denominator += Math.pow(x - xMean, 2);
    });

    const slope = numerator / denominator;
    const intercept = yMean - slope * xMean;
    const residuals = sortedMonths.map(([_, y], x) =>
      Math.pow(y - (intercept + slope * x), 2),
    );
    const stdError = Math.sqrt(
      residuals.reduce((sum, r) => sum + r, 0) / (n - 2),
    );

    return { slope, intercept, stdError };
  }

  private adjustScoreForComparison(score: number, comparison: any): number {
    if (comparison.variance.percentage > 20) score -= 20;
    else if (comparison.variance.percentage > 10) score -= 10;
    return score;
  }

  private adjustScoreForAnomalies(score: number, anomalies: any[]): number {
    if (anomalies.length > 5) score -= 15;
    else if (anomalies.length > 2) score -= 5;
    return score;
  }

  private adjustScoreForTransactionFrequency(
    score: number,
    velocity: any,
  ): number {
    if (velocity.transactionFrequency > 10) score -= 10;
    else if (velocity.transactionFrequency > 5) score -= 5;
    return score;
  }

  private getHealthRating(score: number): string {
    if (score >= 80) return "excellent";
    if (score >= 60) return "good";
    if (score >= 40) return "fair";
    return "poor";
  }

  private getRecommendations(
    score: number,
    comparison: any,
    anomalies: any[],
  ): string[] {
    const recommendations: string[] = [];
    if (score < 60)
      recommendations.push(
        "Review your budget and reduce non-essential spending",
      );
    if (comparison.variance.percentage > 20)
      recommendations.push(
        "Spending increased significantly this month - review categories",
      );
    if (anomalies.length > 5)
      recommendations.push(
        "Multiple unusual transactions detected - verify for fraud",
      );
    if (recommendations.length === 0)
      recommendations.push("Your financial health looks good - keep it up!");
    return recommendations;
  }
}
