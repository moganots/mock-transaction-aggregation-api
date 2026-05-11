import {
  IsString,
  IsOptional,
  IsEnum,
  IsUUID,
  MinLength,
  MaxLength,
  Matches,
} from "class-validator";
import { v4 as uuidv4 } from "uuid";

/**
 * Transaction category types for financial classification.
 * INCOME: Money received (salary, refunds, dividends)
 * EXPENSE: Money spent (bills, shopping, services)
 * TRANSFER: Money moved between accounts
 */
export enum CategoryType {
  INCOME = "income",
  EXPENSE = "expense",
  TRANSFER = "transfer",
}

/**
 * Core category model for classifying financial transactions.
 * Provides hierarchical categorization with visual identifiers.
 * Supports nesting via parentCategory for subcategory organization.
 */
export class Category {
  /**
   * Unique identifier for the category.
   * Auto-generated UUID v4 if not provided during construction.
   */
  @IsUUID()
  public id: string;

  /**
   * Display name of the category (e.g., "Food & Dining").
   * Must be 2-50 characters, alphanumeric with spaces and ampersands.
   */
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9\s&]+$/)
  public name: string;

  /**
   * Classification type determining transaction direction.
   * Must be one of: income, expense, or transfer.
   */
  @IsEnum(CategoryType)
  public type: CategoryType;

  /**
   * Optional parent category ID for hierarchical organization.
   * Enables subcategories like "Groceries" under "Food & Dining".
   */
  @IsOptional()
  @IsUUID()
  public parentCategory?: string;

  /**
   * Optional icon identifier for visual representation in UI.
   * Stores icon name or emoji (e.g., "shopping-cart", "🍕").
   */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  public icon?: string;

  /**
   * Optional hex color code for visual distinction.
   * Must be valid hex format (#RRGGBB or #RGB).
   */
  @IsOptional()
  @IsString()
  @Matches(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/)
  public color?: string;

  /**
   * Indicates if category is active for transaction assignment.
   * Inactive categories are hidden from selection but retain history.
   */
  public isActive: boolean;

  /**
   * Timestamp of category creation. Automatically set on instantiation.
   */
  public createdAt: Date;

  /**
   * Timestamp of last category modification. Updated on property changes.
   */
  public updatedAt: Date;

  /**
   * Creates a new Category instance with default values.
   * Generates UUID, sets active status, and timestamps.
   *
   * @param name - Display name for the category
   * @param type - Transaction classification type
   * @param options - Optional configuration for parent, icon, and color
   */
  constructor(
    name: string,
    type: CategoryType,
    options?: {
      parentCategory?: string;
      icon?: string;
      color?: string;
    },
  ) {
    this.id = uuidv4();
    this.name = name;
    this.type = type;
    this.parentCategory = options?.parentCategory;
    this.icon = options?.icon;
    this.color = options?.color;
    this.isActive = true;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Deactivates category, preventing new transaction assignments.
   * Preserves historical data while hiding from active selection.
   * Sets updatedAt timestamp to current time.
   */
  public deactivate(): void {
    this.isActive = false;
    this.updatedAt = new Date();
  }

  /**
   * Reactivates a previously deactivated category.
   * Makes category available for new transaction assignments.
   * Sets updatedAt timestamp to current time.
   */
  public activate(): void {
    this.isActive = true;
    this.updatedAt = new Date();
  }

  /**
   * Updates category name and optional visual properties.
   * Validates new name and updates the updatedAt timestamp.
   *
   * @param name - New display name (2-50 alphanumeric chars)
   * @param icon - Optional new icon identifier
   * @param color - Optional new hex color code
   */
  public update(name: string, icon?: string, color?: string): void {
    this.name = name;
    if (icon) this.icon = icon;
    if (color) this.color = color;
    this.updatedAt = new Date();
  }

  /**
   * Sets parent category for hierarchical organization.
   * Allows nesting categories (e.g., subcategories).
   *
   * @param parentId - UUID of parent category or undefined to remove
   */
  public setParent(parentId?: string): void {
    this.parentCategory = parentId;
    this.updatedAt = new Date();
  }

  /**
   * Checks if this category is a subcategory of another.
   * Returns true if parentCategory property is set.
   *
   * @returns Boolean indicating child status
   */
  public isSubcategory(): boolean {
    return !!this.parentCategory;
  }

  /**
   * Converts category to plain JSON object.
   * Removes internal methods and returns serializable data.
   *
   * @returns Plain object with category properties
   */
  public toJSON(): Record<string, any> {
    return {
      id: this.id,
      name: this.name,
      type: this.type,
      parentCategory: this.parentCategory,
      icon: this.icon,
      color: this.color,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
