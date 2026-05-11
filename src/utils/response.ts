import { Response } from "express";
import { ApiResponse } from "../types";

export class ResponseHandler {
  static success<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode: number = 200,
    pagination?: any,
  ): void {
    const response: ApiResponse<T> = {
      success: true,
      data,
      message,
      metadata: {
        timestamp: new Date().toISOString(),
        version: "1.0.0",
        pagination,
      },
    };
    res.status(statusCode).json(response);
  }

  static error(
    res: Response,
    error: string,
    statusCode: number = 500,
    message?: string,
  ): void {
    const response: ApiResponse = {
      success: false,
      error,
      message,
      metadata: {
        timestamp: new Date().toISOString(),
        version: "1.0.0",
      },
    };
    res.status(statusCode).json(response);
  }

  static paginated<T>(
    res: Response,
    data: T[],
    total: number,
    page: number,
    limit: number,
    message?: string,
  ): void {
    const totalPages = Math.ceil(total / limit);
    ResponseHandler.success(res, data, message, 200, {
      page,
      limit,
      total,
      totalPages,
    });
  }
}
