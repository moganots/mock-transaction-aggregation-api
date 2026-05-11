import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";

/**
 * Represents a system user with authentication and profile data.
 * Handles password hashing, validation, and serialization.
 */
export class User {
  /** Unique identifier generated on creation. */
  readonly id: string;

  /** User's email used for authentication. Must be unique. */
  email: string;

  /** Hashed password. Never exposed in responses. */
  private password: string;

  /** User's given name for personalization. */
  firstName: string;

  /** User's family name for identification. */
  lastName: string;

  /** Account creation timestamp. Set once, never modified. */
  readonly createdAt: Date;

  /** Last modification timestamp. Updated on any change. */
  updatedAt: Date;

  /** Optional: Whether email is verified (default false). */
  isEmailVerified: boolean;

  /** Optional: Account status flags for access control. */
  status: "active" | "inactive" | "suspended";

  /**
   * Creates a new User instance with default values.
   * @param email - Valid email address for login.
   * @param firstName - User's first name (2-50 chars).
   * @param lastName - User's last name (2-50 chars).
   */
  constructor(email: string, firstName: string, lastName: string) {
    this.id = uuidv4();
    this.email = this.normalizeEmail(email);
    this.firstName = this.normalizeName(firstName);
    this.lastName = this.normalizeName(lastName);
    this.password = "";
    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.isEmailVerified = false;
    this.status = "active";
  }

  /**
   * Normalizes email by trimming and converting to lowercase.
   * @param email - The email to normalize.
   * @returns Normalized email string.
   */
  private normalizeEmail(email: string): string {
    return email.toLowerCase().trim();
  }

  /**
   * Normalizes name by trimming whitespace.
   * @param name - The name to normalize.
   * @returns Normalized name string.
   */
  private normalizeName(name: string): string {
    return name.trim();
  }

  /**
   * Hashes plaintext password with bcrypt (12 rounds).
   * Stores only the hash, never the original value.
   * @param plainPassword - Raw password before hashing.
   */
  async setPassword(plainPassword: string): Promise<void> {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(plainPassword, salt);
    this.updatedAt = new Date();
  }

  /**
   * Verifies candidate password against stored hash.
   * Uses constant-time comparison to prevent timing attacks.
   * @param plainPassword - Password attempt to verify.
   * @returns True if password matches the stored hash.
   */
  async validatePassword(plainPassword: string): Promise<boolean> {
    return this.password ? bcrypt.compare(plainPassword, this.password) : false;
  }

  /**
   * Updates basic profile fields and refreshes timestamp.
   * Password changes require separate setPassword call.
   * @param data - Partial user data to update.
   */
  updateProfile(
    data: Partial<Pick<User, "firstName" | "lastName" | "email">>,
  ): void {
    if (data.firstName) this.firstName = this.normalizeName(data.firstName);
    if (data.lastName) this.lastName = this.normalizeName(data.lastName);
    if (data.email) this.email = this.normalizeEmail(data.email);
    this.updatedAt = new Date();
  }

  /**
   * Marks email as verified (e.g., after confirmation link).
   */
  verifyEmail(): void {
    this.isEmailVerified = true;
    this.updatedAt = new Date();
  }

  /**
   * Suspends user account, preventing new logins.
   */
  suspend(): void {
    this.status = "suspended";
    this.updatedAt = new Date();
  }

  /**
   * Reactivates a previously suspended account.
   */
  activate(): void {
    this.status = "active";
    this.updatedAt = new Date();
  }

  /**
   * Converts to plain object, excluding sensitive password.
   * Safe for API responses and client-side use.
   * @returns User data without password field.
   */
  toJSON(): Omit<User, "password" | "toJSON"> {
    return {
      id: this.id,
      email: this.email,
      firstName: this.firstName,
      lastName: this.lastName,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      isEmailVerified: this.isEmailVerified,
      status: this.status,
    } as unknown as Omit<User, "password" | "toJSON">;
  }

  /**
   * Gets user's full name combining first and last.
   * @returns Full name string for display purposes.
   */
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }

  /**
   * Checks if account is currently active and verified.
   * @returns True if user can perform authenticated actions.
   */
  get isActive(): boolean {
    return this.status === "active" && this.isEmailVerified;
  }
}
