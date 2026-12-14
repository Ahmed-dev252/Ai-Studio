import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";

import ImageAsset from "@/models/ImageAsset";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    const url = new URL(request.url);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 30), 1), 60);
    const type = url.searchParams.get("type");
    const filter: Record<string, unknown> = { ownerId: user._id, status: "ready" };
    if (type === "generated" || type === "edited" || type === "uploaded") filter.assetType = type;
    await connectDB();
    const assets = await ImageAsset.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit).lean().exec();
    const images = await Promise.all(assets.map(async (image) => ({
      id: image._id.toString(),
      name: image.originalName ?? image.prompt?.slice(0, 100) ?? "AI image",
      assetType: image.assetType,
      prompt: image.prompt ?? image.editPrompt ?? "",
      model: image.model ?? null,
      mimeType: image.mimeType,
      createdAt: image.createdAt,
      previewUrl: `/api/images/${image._id}/download?inline=1`,
      downloadUrl: `/api/images/${image._id}/download`,
    })));
    return Response.json({ success: true, images }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Image library error:", error);
    return Response.json({ success: false, message: "Unable to load your image library." }, { status: 500 });
  }
}
