
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import DocumentModel from "@/models/Document";
import ImageAsset from "@/models/ImageAsset";
import Conversation from "@/models/Conversation";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 120) return Response.json({ success: true, results: [] });
  try {
    await connectDB();
    const pattern = new RegExp(escapeRegex(query), "i");
    const [documents, images, conversations] = await Promise.all([
      DocumentModel.find({ ownerId: user._id, $or: [{ originalName: pattern }, { displayName: pattern }] }).sort({ updatedAt: -1 }).limit(5).select("_id originalName displayName status").lean().exec(),
      ImageAsset.find({ ownerId: user._id, status: "ready", $or: [{ originalName: pattern }, { prompt: pattern }, { editPrompt: pattern }] }).sort({ createdAt: -1 }).limit(5).select("_id originalName prompt editPrompt assetType").lean().exec(),
      Conversation.find({ ownerId: user._id, isArchived: false, $or: [{ title: pattern }, { "messages.content": pattern }] }).sort({ lastMessageAt: -1 }).limit(5).select("_id title messages.lastMessageAt").lean().exec(),
    ]);
    const results = [
      ...documents.map((doc) => ({ id: doc._id.toString(), kind: "document", title: doc.displayName || doc.originalName, description: `Document · ${doc.status}`, href: "/documents" })),
      ...images.map((image) => ({ id: image._id.toString(), kind: "image", title: image.originalName || image.prompt?.slice(0, 100) || "AI image", description: `Image · ${image.assetType}`, href: "/library" })),
      ...conversations.map((chat) => ({ id: chat._id.toString(), kind: "chat", title: chat.title, description: `RAG conversation · ${chat.messages?.length ?? 0} messages`, href: `/chat?conversation=${chat._id}` })),
    ].slice(0, 12);
    return Response.json({ success: true, results }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Workspace search error:", error);
    return Response.json({ success: false, message: "Workspace search is unavailable." }, { status: 500 });
  }
}
