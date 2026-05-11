import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { environment } from "../config/environment";
import { User, JwtPayload } from "../types";
import logger from "../utils/logger";

export interface IAuthService {
  register(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<{ user: Omit<User, "password">; token: string }>;
  login(
    email: string,
    password: string,
  ): Promise<{ user: Omit<User, "password">; token: string }>;
  getAllUsers(): Map<string, User>;
  getUserById(id: string): Promise<Omit<User, "password"> | null>;
  userExists(email: string): boolean;
  getUserCount(): number;
  clearUsers(): void;
}

export class AuthService implements IAuthService {
  private users: Map<string, User> = new Map();

  constructor(private loggerService = logger) {
    this.initializeDemoUser().catch((error) => {
      this.loggerService.error("Failed to create demo user:", error);
    });
  }

  private async initializeDemoUser(): Promise<void> {
    const demoEmail = "demo@example.com";

    if (this.users.has(demoEmail)) {
      this.loggerService.info("Demo user already exists, skipping creation");
      return;
    }

    this.loggerService.info(`Creating demo user: ${demoEmail}`);
    const hashedPassword = await bcrypt.hash("Demo@123", 12);
    const demoUser: User = {
      id: uuidv4(),
      email: demoEmail,
      password: hashedPassword,
      firstName: "Demo",
      lastName: "User",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.users.set(demoUser.email, demoUser);
    this.loggerService.info("Demo user created successfully");
  }

  getAllUsers(): Map<string, User> {
    return new Map(this.users);
  }

  async register(userData: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<{ user: Omit<User, "password">; token: string }> {
    const normalizedEmail = userData.email.toLowerCase().trim();

    if (this.users.has(normalizedEmail)) {
      throw new Error("User already exists");
    }

    const hashedPassword = await bcrypt.hash(userData.password, 12);
    const newUser: User = {
      id: uuidv4(),
      email: normalizedEmail,
      password: hashedPassword,
      firstName: userData.firstName.trim(),
      lastName: userData.lastName.trim(),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.users.set(newUser.email, newUser);
    this.loggerService.info(`User registered: ${normalizedEmail}`);

    const token = this.generateToken(newUser);
    const { password, ...userWithoutPassword } = newUser;

    return { user: userWithoutPassword, token };
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ user: Omit<User, "password">; token: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = this.users.get(normalizedEmail);

    if (!user) {
      this.loggerService.warn(
        `Login attempt for non-existent user: ${normalizedEmail}`,
      );
      throw new Error("Invalid credentials");
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      this.loggerService.warn(`Failed login attempt for: ${normalizedEmail}`);
      throw new Error("Invalid credentials");
    }

    this.loggerService.info(`User logged in: ${normalizedEmail}`);
    const token = this.generateToken(user);
    const { password: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, token };
  }

  async getUserById(id: string): Promise<Omit<User, "password"> | null> {
    const user = Array.from(this.users.values()).find((u) => u.id === id);
    if (!user) {
      this.loggerService.warn(`User not found by ID: ${id}`);
      return null;
    }

    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  private generateToken(user: User): string {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
    };

    return jwt.sign(payload, environment.jwt.secret, {
      expiresIn: environment.jwt.expiresIn,
    } as jwt.SignOptions);
  }

  userExists(email: string): boolean {
    return this.users.has(email.toLowerCase().trim());
  }

  getUserCount(): number {
    return this.users.size;
  }

  clearUsers(): void {
    this.users.clear();
    this.loggerService.warn("All users cleared from store");
  }
}
