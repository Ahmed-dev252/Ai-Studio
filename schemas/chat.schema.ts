import { z } from "zod";
export const chatRequestSchema = z.object({ message: z.string().trim().min(1).max(4000).optional(), question: z.string().trim().min(1).max(4000).optional(), documentId: z.string().min(1).optional(), conversationId: z.string().min(1).optional() }).refine((value) => Boolean(value.message || value.question), { message: "A question is required." });
export type ChatRequest = z.infer<typeof chatRequestSchema>;
