import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.js";
import type { RegisterInput } from "../validators/registerSchema.js";
import type { LoginInput } from "../validators/loginSchema.js";

import {
  signAccessToken,
  ACCESS_TOKEN_EXPIRES_IN,
} from "../lib/jwt.js";

export async function registerCustomer(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, 12);

  return prisma.$transaction(async (tx) => {
    const customerRole = await tx.roles.findUnique({
      where: { name: "customer" },
      select: {
        id: true,
        status: true,
      },
    });

    if (!customerRole || customerRole.status !== "active") {
      throw new Error("El rol customer no está disponible");
    }

    const user = await tx.users.create({
      data: {
        first_name: input.first_name,
        last_name: input.last_name,
        email: input.email,
        password_hash: passwordHash,
        phone: input.phone ?? null,
        status: "active",
      },
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        created_at: true,
      },
    });

    await tx.user_roles.create({
      data: {
        user_id: user.id,
        role_id: customerRole.id,
      },
    });

    return {
      ...user,
      role: "customer",
    };
  });
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.users.findUnique({
    where: {
      email: input.email,
    },
    select: {
      id: true,
      first_name: true,
      last_name: true,
      email: true,
      password_hash: true,
      status: true,
      user_roles: {
        where: {
          roles: {
            status: "active",
          },
        },
        select: {
          roles: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  // Hash de referencia cuando el usuario no existe.
  const dummyHash =
    "$2b$12$C6UzMDM.H6dfI/f/IKcEe06cQXU6V2p7YQ4QW4wP3E2s0jR9Y6G6S";

  const passwordValid = await bcrypt.compare(
    input.password,
    user?.password_hash ?? dummyHash
  );

  if (!user || !passwordValid || user.status !== "active") {
    return null;
  }

  const roles = user.user_roles.map(
    (assignment) => assignment.roles.name
  );

  const accessToken = signAccessToken(user.id);

  return {
    access_token: accessToken,
    token_type: "Bearer" as const,
    expires_in: ACCESS_TOKEN_EXPIRES_IN,
    user: {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      roles,
    },
  };
}

export async function getAuthenticatedUser(userId: number) {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      first_name: true,
      last_name: true,
      email: true,
      phone: true,
      status: true,
      created_at: true,
      user_roles: {
        where: {
          roles: {
            status: "active",
          },
        },
        select: {
          roles: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (!user || user.status !== "active") {
    return null;
  }

  return {
    id: user.id,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    phone: user.phone,
    created_at: user.created_at,
    roles: user.user_roles.map(
      (assignment) => assignment.roles.name
    ),
  };
}