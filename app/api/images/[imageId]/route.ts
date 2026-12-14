import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import { deleteR2Object } from "@/lib/storage/r2";
import ImageAsset from "@/models/ImageAsset";

export async function DELETE(_request: Request, { params }: { params: Promise<{ imageId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    const { imageId } = await params;
    if (!mongoose.isValidObjectId(imageId)) return Response.json({ success: false, message: "Invalid image ID." }, { status: 400 });
    await connectDB();
    const image = await ImageAsset.findOne({ _id: imageId, ownerId: user._id }).exec();
    if (!image) return Response.json({ success: false, message: "Image not found." }, { status: 404 });
    await deleteR2Object(image.storageKey);
    await ImageAsset.deleteOne({ _id: image._id, ownerId: user._id }).exec();
    return Response.json({ success: true, message: "Image deleted." });
  } catch (error) {
    console.error("Image deletion error:", error);
    return Response.json({ success: false, message: "Unable to delete this image." }, { status: 500 });
  }
}
