import type { RequestHandler } from "express";

import {
  registerCustomer,
  loginUser,
  getAuthenticatedUser,
} from "../services/authService.js";

import { AppError } from "../errors/AppError.js";
import { registerSchema } from "../validators/registerSchema.js";
import { loginSchema } from "../validators/loginSchema.js";

export const register: RequestHandler = async (req, res, next) => {
  try {
    const result = registerSchema.safeParse(req.body);

    if (!result.success) {
      throw new AppError("Datos inválidos", 400, "VALIDATION_ERROR");
    }

    const user = await registerCustomer(result.data);

    res.status(201).json({
      status: "ok",
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const result = loginSchema.safeParse(req.body);

    if (!result.success) {
      throw new AppError("Datos inválidos", 400, "VALIDATION_ERROR");
    }

    const data = await loginUser(result.data);

    if (!data) {
      throw new AppError(
        "Credenciales incorrectas",
        401,
        "INVALID_CREDENTIALS"
      );
    }

    res.status(200).json({
      status: "ok",
      ...data,
    });
  } catch (error) {
    next(error);
  }
};

export const me: RequestHandler = async (_req, res, next) => {
  try {
    const userId = res.locals.authenticatedUserId;
    const user = await getAuthenticatedUser(userId);

    if (!user) {
      throw new AppError("Usuario no encontrado", 404, "USER_NOT_FOUND");
    }

    res.json({
      status: "ok",
      user,
    });
  } catch (error) {
    next(error);
  }
};