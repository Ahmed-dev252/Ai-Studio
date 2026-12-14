import { z } from "zod";
export const imageGenerationSchema = z.object({ prompt: z.string().trim().min(1).max(4000), model: z.string().trim().min(1).max(200).optional(), aspectRatio: z.enum(["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4"]).optional() });
export const imageEditSchema = imageGenerationSchema.omit({ aspectRatio: true }).extend({ imageId: z.string().min(1) });
export const imageListQuerySchema = z.object({ limit: z.coerce.number().int().min(1).max(60).default(30), type: z.enum(["generated", "edited", "uploaded"]).optional() });
