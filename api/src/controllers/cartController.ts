import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../errors/AppError.js";

async function getCustomer(userId: number) {
  const user = await prisma.users.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(
      "Usuario no encontrado",
      401,
      "USER_NOT_FOUND"
    );
  }

  return prisma.clientes.upsert({
    where: { user_id: userId },
    update: {},
    create: {
      user_id: userId,
      nombre: user.first_name.slice(0, 50),
      apellido: user.last_name.slice(0, 50),
      correo: user.email.length <= 100 ? user.email : null,
    },
  });
}

export const getCart: RequestHandler = async (_req, res, next) => {
  try {
    const customer = await getCustomer(
      res.locals.authenticatedUserId
    );

    const cart = await prisma.carrito.findFirst({
      where: {
        id_cliente: customer.id_cliente,
        estado: "activo",
      },
      include: {
        Detalle_Carrito: {
          include: {
            Productos: true,
          },
        },
      },
    });

    const items = cart?.Detalle_Carrito ?? [];

    const total = items.reduce(
      (sum, item) =>
        sum +
        Number(item.Productos?.precio ?? 0) *
          (item.cantidad ?? 0),
      0
    );

    res.json({ items, total });
  } catch (error) {
    next(error);
  }
};

export const addToCart: RequestHandler = async (req, res, next) => {
  try {
    const customer = await getCustomer(
      res.locals.authenticatedUserId
    );

    const productId = Number(req.body.id_producto);
    const quantity = Number(req.body.cantidad ?? 1);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      productId > 2147483647 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > 2147483647
    ) {
      throw new AppError(
        "Datos inválidos",
        400,
        "INVALID_DATA"
      );
    }

    const product = await prisma.productos.findUnique({
      where: { id_producto: productId },
    });

    if (!product) {
      throw new AppError(
        "Producto no encontrado",
        404,
        "PRODUCT_NOT_FOUND"
      );
    }

    if (quantity > (product.stock ?? 0)) {
      throw new AppError(
        "Stock insuficiente",
        400,
        "INSUFFICIENT_STOCK"
      );
    }

    let cart = await prisma.carrito.findFirst({
      where: {
        id_cliente: customer.id_cliente,
        estado: "activo",
      },
    });

    if (!cart) {
      cart = await prisma.carrito.create({
        data: {
          id_cliente: customer.id_cliente,
          fecha_creacion: new Date(),
          estado: "activo",
        },
      });
    }

    const item = await prisma.detalle_Carrito.findFirst({
      where: {
        id_carrito: cart.id_carrito,
        id_producto: productId,
      },
    });

    const newQuantity = (item?.cantidad ?? 0) + quantity;

    if (newQuantity > (product.stock ?? 0)) {
      throw new AppError(
        "Stock insuficiente",
        400,
        "INSUFFICIENT_STOCK"
      );
    }

    if (item) {
      await prisma.detalle_Carrito.update({
        where: {
          id_detalle_carrito: item.id_detalle_carrito,
        },
        data: {
          cantidad: newQuantity,
        },
      });
    } else {
      await prisma.detalle_Carrito.create({
        data: {
          id_carrito: cart.id_carrito,
          id_producto: productId,
          cantidad: quantity,
        },
      });
    }

    res.status(200).json({
      message: "Producto agregado al carrito",
    });
  } catch (error) {
    next(error);
  }
};

export const removeFromCart: RequestHandler = async (req, res, next) => {
  try {
    const customer = await getCustomer(
      res.locals.authenticatedUserId
    );

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
      throw new AppError(
        "Identificador inválido",
        400,
        "INVALID_ID"
      );
    }

    const result = await prisma.detalle_Carrito.deleteMany({
      where: {
        id_detalle_carrito: id,
        Carrito: {
          id_cliente: customer.id_cliente,
          estado: "activo",
        },
      },
    });

    if (result.count === 0) {
      throw new AppError(
        "Producto no encontrado en el carrito",
        404,
        "ITEM_NOT_FOUND"
      );
    }

    res.json({
      message: "Producto eliminado del carrito",
    });
  } catch (error) {
    next(error);
  }
};