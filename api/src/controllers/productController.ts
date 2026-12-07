import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma.js";

export const getProducts: RequestHandler = async (_req, res, next) => {
  try {
    const products = await prisma.productos.findMany({
      include: {
        Categorias: true,
      },
    });

    res.status(200).json(products);
  } catch (error) {
    next(error);
  }
};

export const getProductById: RequestHandler = async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
      res.status(400).json({
        message: "Identificador inválido",
      });
      return;
    }

    const product = await prisma.productos.findUnique({
      where: {
        id_producto: id,
      },
      include: {
        Categorias: true,
      },
    });

    if (!product) {
      res.status(404).json({
        message: "Producto no encontrado",
      });
      return;
    }

    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};