import { Request, Response, NextFunction } from "express";
import { validationResult, ValidationChain } from "express-validator";
import { ResponseHandler } from "../utils/response";

/**
 * Middleware for validating incoming requests using express-validator rules.
 * Processes validation chains and returns formatted error responses.
 */
export class ValidationMiddleware {
  /**
   * Executes validation chains and handles validation errors.
   * Runs all validations, collects errors, and returns 422 on failure.
   *
   * @param validations - Array of express-validator validation chains
   * @returns Express middleware function that processes and validates requests
   */
  static validate(validations: ValidationChain[]) {
    return async (req: Request, res: Response, next: NextFunction) => {
      await Promise.all(validations.map((validation) => validation.run(req)));

      const errors = validationResult(req);

      if (errors.isEmpty()) {
        return next();
      }

      const extractedErrors: string[] = [];
      errors.array().map((err) => extractedErrors.push(err.msg));

      ResponseHandler.error(
        res,
        "Validation failed",
        422,
        extractedErrors.join(", "),
      );
    };
  }
}
