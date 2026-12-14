import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import { generateImage } from "@/lib/ai/image-generation";
import { downloadBufferFromR2, uploadBufferToR2, deleteR2Object } from "@/lib/storage/r2";
import ImageAsset from "@/models/ImageAsset";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export const maxDuration = 240;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  const [userLimit, globalLimit] = await Promise.all([
    checkRateLimit({ key: `image-edit:${user._id}`, limit: 12, windowMs: 60 * 60 * 1000 }),
    checkRateLimit({ key: "image-edit:global", limit: 80, windowMs: 60 * 60 * 1000 }),
  ]);
  if (!userLimit.allowed || !globalLimit.allowed) return rateLimitResponse(Math.max(userLimit.retryAfterSeconds, globalLimit.retryAfterSeconds));
  let uploadedKey: string | null = null;
  try {
    const body = await request.json() as Record<string, unknown>;
    const imageId = typeof body.imageId === "string" ? body.imageId : "";
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!mongoose.isValidObjectId(imageId)) return Response.json({ success: false, message: "Choose a valid source image." }, { status: 400 });
    if (!prompt || prompt.length > 4000) return Response.json({ success: false, message: "Enter an edit instruction of 1–4,000 characters." }, { status: 400 });
    await connectDB();
    const source = await ImageAsset.findOne({ _id: imageId, ownerId: user._id, status: "ready" }).exec();
    if (!source) return Response.json({ success: false, message: "Source image not found." }, { status: 404 });
    if (source.mimeType === "image/svg+xml") return Response.json({ success: false, message: "SVG images cannot be used as edit references." }, { status: 415 });
    const reference = await downloadBufferFromR2(source.storageKey);
    const generated = await generateImage({ prompt, model: typeof body.model === "string" ? body.model : undefined, reference: { buffer: reference, mimeType: source.mimeType } });
    const stored = await uploadBufferToR2({ buffer: generated.buffer, ownerId: user._id.toString(), category: "images", contentType: generated.mimeType, extension: generated.mimeType === "image/jpeg" ? ".jpg" : generated.mimeType === "image/webp" ? ".webp" : ".png" });
    uploadedKey = stored.key;
    const asset = await ImageAsset.create({ ownerId: user._id, assetType: "edited", originalName: `Edited - ${source.originalName ?? source.prompt?.slice(0, 60) ?? "image"}`, editPrompt: prompt, model: generated.model, parentAssetId: source._id, storageProvider: "r2", storageBucket: stored.bucket, storageKey: stored.key, mimeType: generated.mimeType, status: "ready" });
    return Response.json({ success: true, image: { id: asset._id.toString(), name: asset.originalName, prompt, model: generated.model, mimeType: asset.mimeType, createdAt: asset.createdAt, previewUrl: `/api/images/${asset._id}/download?inline=1` } }, { status: 201 });
  } catch (error) {
    if (uploadedKey) await deleteR2Object(uploadedKey).catch((cleanupError) => console.error("Image edit rollback failed:", cleanupError));
    console.error("AI image edit error:", error);
    return Response.json({ success: false, message: error instanceof Error ? error.message : "Image editing failed." }, { status: 502 });
  }
}
