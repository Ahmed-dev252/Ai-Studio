import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import Conversation from "@/models/Conversation";

export async function GET(_request: Request, { params }: { params: Promise<{ Id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    const { Id } = await params;
    if (!mongoose.isValidObjectId(Id)) return Response.json({ success: false, message: "Invalid conversation ID." }, { status: 400 });
    await connectDB();
    const conversation = await Conversation.findOne({ _id: Id, ownerId: user._id, isArchived: false }).lean().exec();
    if (!conversation) return Response.json({ success: false, message: "Conversation not found." }, { status: 404 });
    return Response.json({ success: true, conversation: { id: conversation._id.toString(), title: conversation.title, documentIds: (conversation.documentIds ?? []).map((id) => id.toString()), messages: (conversation.messages ?? []).map((message, index) => ({ id: `${conversation._id}-${index}`, role: message.role, content: message.content, sources: message.sources ?? [], createdAt: message.createdAt })), lastMessageAt: conversation.lastMessageAt, createdAt: conversation.createdAt } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Conversation read error:", error);
    return Response.json({ success: false, message: "Unable to load conversation." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ Id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    const { Id } = await params;
    if (!mongoose.isValidObjectId(Id)) return Response.json({ success: false, message: "Invalid conversation ID." }, { status: 400 });
    const body = await request.json() as { title?: unknown };
    if (typeof body.title !== "string" || !body.title.trim() || body.title.trim().length > 150) return Response.json({ success: false, message: "Title must be 1–150 characters." }, { status: 400 });
    await connectDB();
    const conversation = await Conversation.findOneAndUpdate({ _id: Id, ownerId: user._id, isArchived: false }, { $set: { title: body.title.trim() } }, { new: true }).exec();
    if (!conversation) return Response.json({ success: false, message: "Conversation not found." }, { status: 404 });
    return Response.json({ success: true, conversation: { id: conversation._id.toString(), title: conversation.title } });
  } catch (error) {
    console.error("Conversation update error:", error);
    return Response.json({ success: false, message: "Unable to update conversation." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ Id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  try {
    const { Id } = await params;
    if (!mongoose.isValidObjectId(Id)) return Response.json({ success: false, message: "Invalid conversation ID." }, { status: 400 });
    await connectDB();
    const result = await Conversation.updateOne({ _id: Id, ownerId: user._id, isArchived: false }, { $set: { isArchived: true } }).exec();
    if (result.modifiedCount !== 1) return Response.json({ success: false, message: "Conversation not found." }, { status: 404 });
    return Response.json({ success: true, message: "Conversation archived." });
  } catch (error) {
    console.error("Conversation archive error:", error);
    return Response.json({ success: false, message: "Unable to archive conversation." }, { status: 500 });
  }
}
