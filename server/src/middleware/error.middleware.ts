import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../types";

// Custom error class
export class ApiError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = "ApiError";
  }
}

// Error handler middleware
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) => {
  console.error("Error:", err);

  if (err instanceof ApiError) {
    const response: ApiResponse = {
      success: false,
      error: err.message,
    };
    return res.status(err.statusCode).json(response);
  }

  // Validation errors
  if (err.name === "ValidationError") {
    const response: ApiResponse = {
      success: false,
      error: err.message,
    };
    return res.status(400).json(response);
  }

  // Default error
  const response: ApiResponse = {
    success: false,
    error: "Internal server error",
  };
  return res.status(500).json(response);
};

// Not found handler
export const notFoundHandler = (req: Request, res: Response) => {
  const response: ApiResponse = {
    success: false,
    error: `Route ${req.method} ${req.path} not found`,
  };
  res.status(404).json(response);
};

// Async handler wrapper to catch errors in async route handlers
type AsyncHandlerFunction = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

export const asyncHandler = (fn: AsyncHandlerFunction) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
