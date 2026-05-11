import { v4 as uuidv4 } from "uuid";

/**
 * Transaction Model
 *
 * Represents a financial transaction with full lifecycle management.
 * Handles validation, transformation, and categorization logic.
 *
 * @class TransactionModel
 * @description Core domain model for all financial transaction operations
 * @author API Team
 * @version 1.0.0
 * @since 2024-01-01
 *
 * @example
 * ```typescript
 * const transaction = new TransactionModel({
 *   userId: 'user-123',
 *   amount: 150.00,
 *   currency: 'USD',
 *   type: 'debit',
 *   description: 'Grocery shopping at Walmart',
 *   source: 'credit_card'
 * });
 * ```
 */
export class TransactionModel {
  public readonly id: string;
  public readonly userId: string;
  private _amount: number;
  public readonly currency: string;
  public readonly type: TransactionType;
  private _category: string;
  public subcategory?: string;
  private _description: string;
  public merchant?: string;
  public readonly source: TransactionSource;
  private _status: TransactionStatus;
  public readonly reference: string;
  public metadata: Record<string, any>;
  public readonly transactionDate: Date;
  public readonly createdAt: Date;
  private _updatedAt: Date;

  constructor(data: {
    userId: string;
    amount: number;
    currency: string;
    type: TransactionType;
    description: string;
    source: TransactionSource;
    category?: string;
    subcategory?: string;
    merchant?: string;
    status?: TransactionStatus;
    reference?: string;
    metadata?: Record<string, any>;
    transactionDate?: Date;
    id?: string;
  }) {
    this.validateRequiredFields(data);
    this.id = data.id || uuidv4();
    this.userId = data.userId;
    this.currency = data.currency.toUpperCase();
    this.type = data.type;
    this.source = data.source;
    this.reference = data.reference || this.generateReference();
    this.transactionDate = data.transactionDate || new Date();
    this.createdAt = new Date();
    this._updatedAt = new Date();
    this._amount = this.normalizeAmount(data.amount);
    this._category = data.category || this.inferCategory(data.description);
    this._description = data.description.trim();
    this._status = data.status || "pending";
    this.subcategory = data.subcategory;
    this.merchant = data.merchant;
    this.metadata = data.metadata || {};
  }

  get amount(): number {
    return Math.abs(this._amount);
  }

  get signedAmount(): number {
    return this._amount;
  }

  get category(): string {
    return this._category;
  }

  get description(): string {
    return this._description;
  }

  get status(): TransactionStatus {
    return this._status;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  public updateAmount(newAmount: number): void {
    if (newAmount === 0) {
      throw new Error("Transaction amount cannot be zero");
    }
    this._amount = this.normalizeAmount(newAmount);
    this.touch();
  }

  public updateCategory(category: string, subcategory?: string): void {
    if (!category || category.trim().length === 0) {
      throw new Error("Category cannot be empty");
    }
    this._category = category.trim();
    this.subcategory = subcategory?.trim();
    this.touch();
  }

  public updateDescription(
    description: string,
    updateCategory: boolean = true,
  ): void {
    if (!description || description.trim().length === 0) {
      throw new Error("Description cannot be empty");
    }
    if (description.length > 500) {
      throw new Error("Description exceeds maximum length of 500 characters");
    }

    this._description = description.trim();

    if (updateCategory) {
      this._category = this.inferCategory(this._description);
    }

    this.touch();
  }

  public updateStatus(status: TransactionStatus): void {
    if (!this.isValidStatusTransition(this._status, status)) {
      throw new Error(
        `Invalid status transition from '${this._status}' to '${status}'`,
      );
    }
    this._status = status;
    this.touch();
  }

  public addMetadata(key: string, value: any): void {
    const keys = key.split(".");
    let current = this.metadata;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }

    current[keys[keys.length - 1]] = value;
    this.touch();
  }

  public isDebit(): boolean {
    return this.type === "debit";
  }

  public isCredit(): boolean {
    return this.type === "credit";
  }

  public isFinalized(): boolean {
    return ["completed", "failed", "cancelled"].includes(this._status);
  }

  public isInDateRange(startDate: Date, endDate: Date): boolean {
    return this.transactionDate >= startDate && this.transactionDate <= endDate;
  }

  public getAgeInDays(): number {
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - this.transactionDate.getTime());
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  }

  public toString(): string {
    const prefix = this.type.toUpperCase();
    const amount = this.amount.toFixed(2);
    const status = this._status.toUpperCase();
    return `[${prefix}] $${amount} - ${this._description} (${status})`;
  }

  public toJSON(): Record<string, any> {
    return {
      id: this.id,
      userId: this.userId,
      amount: this._amount,
      absoluteAmount: this.amount,
      currency: this.currency,
      type: this.type,
      category: this._category,
      subcategory: this.subcategory,
      description: this._description,
      merchant: this.merchant,
      source: this.source,
      status: this._status,
      reference: this.reference,
      metadata: this.metadata,
      transactionDate: this.transactionDate.toISOString(),
      createdAt: this.createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
    };
  }

  public static fromJSON(json: Record<string, any>): TransactionModel {
    return new TransactionModel({
      id: json.id,
      userId: json.userId,
      amount: json.amount,
      currency: json.currency,
      type: json.type as TransactionType,
      description: json.description,
      source: json.source as TransactionSource,
      category: json.category,
      subcategory: json.subcategory,
      merchant: json.merchant,
      status: json.status as TransactionStatus,
      reference: json.reference,
      metadata: json.metadata,
      transactionDate: json.transactionDate
        ? new Date(json.transactionDate)
        : undefined,
    });
  }

  private normalizeAmount(amount: number): number {
    const absAmount = Math.abs(amount);
    return this.type === "debit" ? -absAmount : absAmount;
  }

  private validateRequiredFields(data: any): void {
    const requiredFields = [
      "userId",
      "amount",
      "currency",
      "type",
      "description",
      "source",
    ];

    for (const field of requiredFields) {
      if (data[field] === undefined || data[field] === null) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    if (data.amount === 0) {
      throw new Error("Transaction amount cannot be zero");
    }

    if (data.currency && !/^[A-Z]{3}$/.test(data.currency)) {
      throw new Error("Currency must be a valid 3-letter ISO 4217 code");
    }
  }

  private generateReference(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `TXN-${timestamp}-${random}`;
  }

  private inferCategory(description: string): string {
    const desc = description.toLowerCase();

    const categoryRules: Record<string, string[]> = {
      "Food & Dining": [
        "restaurant",
        "food",
        "grocery",
        "cafe",
        "coffee",
        "pizza",
        "uber eats",
        "doordash",
      ],
      Transportation: [
        "uber",
        "lyft",
        "gas",
        "fuel",
        "parking",
        "transit",
        "taxi",
        "train",
        "bus",
      ],
      Shopping: [
        "amazon",
        "walmart",
        "target",
        "mall",
        "store",
        "shop",
        "purchase",
        "best buy",
      ],
      Entertainment: [
        "netflix",
        "spotify",
        "cinema",
        "movie",
        "game",
        "concert",
        "subscription",
      ],
      Utilities: [
        "electric",
        "water",
        "internet",
        "phone",
        "bill",
        "utility",
        "comcast",
        "verizon",
      ],
      Healthcare: [
        "doctor",
        "hospital",
        "pharmacy",
        "medical",
        "dental",
        "health",
        "cvs",
        "walgreens",
      ],
      Travel: [
        "flight",
        "hotel",
        "airbnb",
        "airline",
        "booking",
        "delta",
        "united",
        "hilton",
      ],
    };

    for (const [category, keywords] of Object.entries(categoryRules)) {
      if (keywords.some((keyword) => desc.includes(keyword))) {
        return category;
      }
    }

    return this.type === "credit" ? "Income" : "Other Expenses";
  }

  private isValidStatusTransition(
    currentStatus: TransactionStatus,
    newStatus: TransactionStatus,
  ): boolean {
    const validTransitions: Record<TransactionStatus, TransactionStatus[]> = {
      pending: ["completed", "failed", "cancelled"],
      completed: [],
      failed: ["pending"],
      cancelled: [],
    };

    return validTransitions[currentStatus]?.includes(newStatus) ?? false;
  }

  private touch(): void {
    this._updatedAt = new Date();
  }
}

/**
 * Enum for valid transaction types
 * @enum {string}
 */
export type TransactionType = "credit" | "debit";

/**
 * Enum for valid transaction sources
 * @enum {string}
 */
export type TransactionSource =
  | "bank"
  | "credit_card"
  | "mobile_money"
  | "investment";

/**
 * Enum for valid transaction statuses
 * @enum {string}
 */
export type TransactionStatus =
  | "pending"
  | "completed"
  | "failed"
  | "cancelled";

/**
 * Transaction filter options interface
 * Used for querying and filtering transactions
 */
export interface TransactionFilters {
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  type?: TransactionType;
  categories?: string[];
  sources?: string[];
  minAmount?: number;
  maxAmount?: number;
  status?: TransactionStatus;
  search?: string;
}

/**
 * Transaction statistics interface
 * Represents aggregated metrics for a set of transactions
 */
export interface TransactionStats {
  count: number;
  totalAmount: number;
  averageAmount: number;
  maxAmount: number;
  minAmount: number;
  creditCount: number;
  debitCount: number;
  totalCredits: number;
  totalDebits: number;
  netAmount: number;
}

export default TransactionModel;
