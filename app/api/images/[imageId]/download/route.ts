import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import { downloadBufferFromR2 } from "@/lib/storage/r2";
import ImageAsset from "@/models/ImageAsset";

export async function GET(request: Request, { params }: { params: Promise<{ imageId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    const { imageId } = await params;
    if (!mongoose.isValidObjectId(imageId)) return Response.json({ success: false, message: "Invalid image ID." }, { status: 400 });
    await connectDB();
    const image = await ImageAsset.findOne({ _id: imageId, ownerId: user._id, status: "ready" }).exec();
    if (!image) return Response.json({ success: false, message: "Image not found." }, { status: 404 });
    const bytes = await downloadBufferFromR2(image.storageKey);
    const inline = new URL(request.url).searchParams.get("inline") === "1";
    const fileName = (image.originalName ?? `${image.assetType}-${image._id}.png`).replace(/[\r\n"\\]/g, "_");
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": image.mimeType, "Content-Length": String(bytes.byteLength), "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(fileName)}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    console.error("Image download error:", error);
    return Response.json({ success: false, message: "Unable to retrieve this image." }, { status: 500 });
  }
}
