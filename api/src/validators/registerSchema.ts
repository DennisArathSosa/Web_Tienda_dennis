import { z } from "zod";

export const registerSchema = z.strictObject({
  first_name: z.string().trim().min(2).max(100),
  last_name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().pipe(z.email().max(255)),
  password: z.string().min(12).max(72),
  phone: z.string().trim().max(30).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
