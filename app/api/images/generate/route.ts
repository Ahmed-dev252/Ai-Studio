import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import { generateImage } from "@/lib/ai/image-generation";
import { uploadBufferToR2, deleteR2Object } from "@/lib/storage/r2";
import ImageAsset from "@/models/ImageAsset";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export const maxDuration = 240;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  const [userLimit, globalLimit] = await Promise.all([
    checkRateLimit({ key: `image-generate:${user._id}`, limit: 8, windowMs: 60 * 60 * 1000 }),
    checkRateLimit({ key: "image-generate:global", limit: 60, windowMs: 60 * 60 * 1000 }),
  ]);
  if (!userLimit.allowed || !globalLimit.allowed) return rateLimitResponse(Math.max(userLimit.retryAfterSeconds, globalLimit.retryAfterSeconds));
  let uploadedKey: string | null = null;
  try {
    const body = await request.json() as Record<string, unknown>;
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 4000) {
      return Response.json({ success: false, message: "Enter a prompt of 1–4,000 characters." }, { status: 400 });
    }
    const model = typeof body.model === "string" ? body.model.trim() : undefined;
    const aspectRatio = typeof body.aspectRatio === "string" ? body.aspectRatio : undefined;
    const allowedRatios = ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4"];
    if (aspectRatio && !allowedRatios.includes(aspectRatio)) {
      return Response.json({ success: false, message: "Unsupported aspect ratio." }, { status: 400 });
    }
    const generated = await generateImage({ prompt, model, aspectRatio });
    await connectDB();
    const stored = await uploadBufferToR2({ buffer: generated.buffer, ownerId: user._id.toString(), category: "images", contentType: generated.mimeType, extension: generated.mimeType === "image/jpeg" ? ".jpg" : generated.mimeType === "image/webp" ? ".webp" : ".png" });
    uploadedKey = stored.key;
    const asset = await ImageAsset.create({ ownerId: user._id, assetType: "generated", prompt, model: generated.model, storageProvider: "r2", storageBucket: stored.bucket, storageKey: stored.key, mimeType: generated.mimeType, status: "ready" });
    return Response.json({ success: true, image: { id: asset._id.toString(), name: prompt.slice(0, 100), prompt, model: generated.model, mimeType: asset.mimeType, createdAt: asset.createdAt, previewUrl: `/api/images/${asset._id}/download?inline=1` } }, { status: 201 });
  } catch (error) {
    if (uploadedKey) await deleteR2Object(uploadedKey).catch((cleanupError) => console.error("Image rollback failed:", cleanupError));
    const message = error instanceof Error ? error.message : "Image generation failed.";
    console.error("Image generation error:", error);
    return Response.json({ success: false, message }, { status: 502 });
  }
}
