import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import Conversation from "@/models/Conversation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    await connectDB();
    const conversations = await Conversation.find({ ownerId: user._id, isArchived: false }).sort({ lastMessageAt: -1 }).limit(50).select("title messages lastMessageAt createdAt").lean().exec();
    return Response.json({ success: true, conversations: conversations.map((item) => ({ id: item._id.toString(), title: item.title, messageCount: item.messages?.length ?? 0, lastMessage: item.messages?.at(-1)?.content ?? "", lastMessageAt: item.lastMessageAt, createdAt: item.createdAt })) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Conversation list error:", error);
    return Response.json({ success: false, message: "Unable to load conversations." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    const body = await request.json().catch(() => ({})) as { title?: unknown };
    const title = typeof body.title === "string" ? body.title.trim() : "New conversation";
    if (title.length > 150) return Response.json({ success: false, message: "Title cannot exceed 150 characters." }, { status: 400 });
    await connectDB();
    const conversation = await Conversation.create({ ownerId: user._id, title: title || "New conversation", documentIds: [], messages: [], isArchived: false });
    return Response.json({ success: true, conversation: { id: conversation._id.toString(), title: conversation.title, messages: [] } }, { status: 201 });
  } catch (error) {
    console.error("Conversation create error:", error);
    return Response.json({ success: false, message: "Unable to create conversation." }, { status: 500 });
  }
}
