import { z } from "zod";
export const documentListQuerySchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) });
export const documentNameSchema = z.string().trim().min(1).max(180);
