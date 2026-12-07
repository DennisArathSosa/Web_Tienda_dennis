import { z } from "zod";

export const idParamSchema = z.object({
  id: z.coerce.number<number>().int().positive(),
});

export const paginationSchema = z.object({
  page: z.coerce.number<number>()
    .int()
    .positive()
    .default(1),

  limit: z.coerce.number<number>()
    .int()
    .min(1)
    .max(100)
    .default(20),
});