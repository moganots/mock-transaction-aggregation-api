import { body, query } from "express-validator";

export class TransactionValidator {
  static create = [
    body("amount")
      .isFloat()
      .withMessage("Amount must be a valid number")
      .notEmpty()
      .withMessage("Amount is required"),
    body("currency")
      .isIn(["USD", "EUR", "GBP", "JPY", "CAD"])
      .withMessage("Invalid currency"),
    body("type")
      .isIn(["credit", "debit"])
      .withMessage("Type must be either credit or debit"),
    body("description")
      .trim()
      .notEmpty()
      .withMessage("Description is required")
      .isLength({ max: 500 })
      .withMessage("Description must be less than 500 characters"),
    body("source")
      .isIn(["bank", "credit_card", "mobile_money", "investment"])
      .withMessage("Invalid source"),
  ];

  static query = [
    query("page")
      .optional()
      .isInt({ min: 1 })
      .withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Limit must be between 1 and 100"),
    query("startDate")
      .optional()
      .isISO8601()
      .withMessage("Invalid start date format"),
    query("endDate")
      .optional()
      .isISO8601()
      .withMessage("Invalid end date format"),
  ];
}
