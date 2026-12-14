import { connectDB } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import DocumentModel from "@/models/Document";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page") ?? 1);
    const limit = Number(url.searchParams.get("limit") ?? 20);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) return Response.json({ success: false, message: "Invalid pagination parameters." }, { status: 400 });
    await connectDB();
    const filter = { ownerId: user._id };
    const [documents, total] = await Promise.all([DocumentModel.find(filter).select("_id originalName displayName mimeType sizeBytes status extractionMethod pageCount chunkCount createdAt updatedAt").sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean().exec(), DocumentModel.countDocuments(filter).exec()]);
    return Response.json({ success: true, documents: documents.map((document) => ({ id: document._id.toString(), name: document.displayName || document.originalName, originalName: document.originalName, displayName: document.displayName ?? null, mimeType: document.mimeType, sizeBytes: document.sizeBytes, status: document.status, extractionMethod: document.extractionMethod, pageCount: document.pageCount ?? null, chunkCount: document.chunkCount, createdAt: document.createdAt, updatedAt: document.updatedAt })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Document listing error:", error);
    return Response.json({ success: false, message: "Unable to retrieve documents." }, { status: 500 });
  }
}

export { POST } from "./upload/route";
