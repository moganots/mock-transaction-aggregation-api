import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";
import { ResponseHandler } from "../utils/response";
import logger from "../utils/logger";

/**
 * Controller handling authentication-related HTTP requests.
 * Manages user registration, login, and profile retrieval.
 */
export class AuthController {
  constructor(private authService: AuthService) {}

  /**
   * Registers a new user with email, password, and name.
   * Returns 201 on success or 400 on validation error.
   */
  register = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password, firstName, lastName } = req.body;
      const result = await this.authService.register({
        email,
        password,
        firstName,
        lastName,
      });
      ResponseHandler.success(res, result, "User registered successfully", 201);
    } catch (error: any) {
      logger.error("Registration error:", error);
      ResponseHandler.error(res, error.message, 400);
    }
  };

  /**
   * Authenticates user with email and password.
   * Returns auth token on success or 401 on failure.
   */
  login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, password } = req.body;
      const result = await this.authService.login(email, password);
      ResponseHandler.success(res, result, "Login successful");
    } catch (error: any) {
      logger.error("Login error:", error);
      ResponseHandler.error(res, error.message, 401);
    }
  };

  /**
   * Retrieves authenticated user's profile data.
   * Returns 404 if user not found or 500 on server error.
   */
  getProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        ResponseHandler.error(res, "User not found", 404);
        return;
      }
      const user = await this.authService.getUserById(userId);
      if (!user) {
        ResponseHandler.error(res, "User not found", 404);
        return;
      }
      ResponseHandler.success(res, user);
    } catch (error: any) {
      logger.error("Get profile error:", error);
      ResponseHandler.error(res, error.message, 500);
    }
  };
}
