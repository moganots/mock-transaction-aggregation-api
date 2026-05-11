export interface User {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  type: "credit" | "debit";
  category: string;
  subcategory?: string;
  description: string;
  merchant?: string;
  source: "bank" | "credit_card" | "mobile_money" | "investment";
  status: "pending" | "completed" | "failed" | "cancelled";
  reference: string;
  metadata: Record<string, any>;
  transactionDate: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  type: "income" | "expense" | "transfer";
  parentCategory?: string;
  icon?: string;
  color?: string;
}

export interface AggregationQuery {
  userId: string;
  startDate?: Date;
  endDate?: Date;
  categories?: string[];
  sources?: string[];
  groupBy?:
    | "day"
    | "week"
    | "month"
    | "quarter"
    | "year"
    | "category"
    | "source";
  type?: "credit" | "debit";
  minAmount?: number;
  maxAmount?: number;
}

export interface AggregationResult {
  period?: string;
  totalAmount: number;
  transactionCount: number;
  averageAmount: number;
  categories: CategorySummary[];
  sources: SourceSummary[];
  trends: TrendData[];
}

export interface CategorySummary {
  category: string;
  totalAmount: number;
  count: number;
  percentage: number;
}

export interface SourceSummary {
  source: string;
  totalAmount: number;
  count: number;
  percentage: number;
}

export interface TrendData {
  period: string;
  totalAmount: number;
  count: number;
  change: number;
  changePercentage: number;
}

export interface JwtPayload {
  userId: string;
  email: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  metadata?: {
    timestamp: string;
    version: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}
