
import type { ErrorRequestHandler } from "express";

import { AppError } from "../errors/index.js";

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  _next
) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      status: "error",
      message: error.message,
      code: error.code,
    });
  }

  console.error("Error interno:", error);

  return res.status(500).json({
    status: "error",
    message: "Error interno del servidor",
    code: "INTERNAL_SERVER_ERROR",
  });
};
