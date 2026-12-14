import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";

import DocumentModel from "@/models/Document";
import ImageAsset from "@/models/ImageAsset";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    await connectDB();
    const [documents, assets] = await Promise.all([
      DocumentModel.find({ ownerId: user._id }).sort({ createdAt: -1 }).limit(60).select("_id originalName displayName mimeType sizeBytes status pageCount chunkCount createdAt").lean().exec(),
      ImageAsset.find({ ownerId: user._id, status: "ready" }).sort({ createdAt: -1 }).limit(60).lean().exec(),
    ]);
    const images = await Promise.all(assets.map(async (image) => ({ id: image._id.toString(), name: image.originalName ?? image.prompt?.slice(0, 100) ?? "AI image", type: image.assetType, mimeType: image.mimeType, createdAt: image.createdAt, previewUrl: `/api/images/${image._id}/download?inline=1`, downloadUrl: `/api/images/${image._id}/download` })));
    return Response.json({ success: true, documents: documents.map((doc) => ({ id: doc._id.toString(), name: doc.displayName || doc.originalName, mimeType: doc.mimeType, sizeBytes: doc.sizeBytes, status: doc.status, pageCount: doc.pageCount ?? null, chunkCount: doc.chunkCount, createdAt: doc.createdAt })), images }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Library listing error:", error);
    return Response.json({ success: false, message: "Unable to load your library." }, { status: 500 });
  }
}
