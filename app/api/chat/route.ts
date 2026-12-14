import mongoose from "mongoose";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";
import DocumentModel from "@/models/Document";
import Conversation from "@/models/Conversation";
import { retrieveRelevantContext } from "@/lib/rag/retrieval";
import { generateRagAnswer } from "@/lib/ai/generate-answer";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export const maxDuration = 120;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  const limit = await checkRateLimit({ key: `chat:${user._id}`, limit: 60, windowMs: 10 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const body = await request.json() as Record<string, unknown>;
    const question = typeof body.message === "string" ? body.message.trim() : typeof body.question === "string" ? body.question.trim() : "";
    if (!question || question.length > 4000) return Response.json({ success: false, message: "Enter a question of 1–4,000 characters." }, { status: 400 });
    const documentId = typeof body.documentId === "string" && body.documentId ? body.documentId : undefined;
    const conversationId = typeof body.conversationId === "string" && body.conversationId ? body.conversationId : undefined;
    if (documentId && !mongoose.isValidObjectId(documentId)) return Response.json({ success: false, message: "Invalid document ID." }, { status: 400 });
    if (conversationId && !mongoose.isValidObjectId(conversationId)) return Response.json({ success: false, message: "Invalid conversation ID." }, { status: 400 });
    await connectDB();
    if (conversationId && !(await Conversation.exists({ _id: conversationId, ownerId: user._id, isArchived: false }))) return Response.json({ success: false, message: "Conversation not found." }, { status: 404 });
    const documentFilter = { ownerId: user._id, status: "ready" as const, ...(documentId ? { _id: documentId } : {}) };
    const readyDocument = await DocumentModel.exists(documentFilter);
    let answer = "I couldn't find relevant information in your uploaded documents to answer this question.";
    let sources: Array<{ id: string; title: string; documentId: string; pageNumber: number | null; chunkIndex: number | null; score: number }> = [];
    if (readyDocument) {
      const retrieval = await retrieveRelevantContext({ ownerId: user._id.toString(), question, documentId, topK: 5 });
      if (retrieval.hasRelevantContext) {
        const result = await generateRagAnswer({ question, context: retrieval.context });
        answer = result.answer;
        sources = retrieval.sources;
      }
    }
    const conversation = conversationId
      ? await Conversation.findOne({ _id: conversationId, ownerId: user._id, isArchived: false }).exec()
      : await Conversation.create({ ownerId: user._id, title: question.slice(0, 70), documentIds: documentId ? [new mongoose.Types.ObjectId(documentId)] : [], messages: [], isArchived: false });
    if (!conversation) return Response.json({ success: false, message: "Conversation not found." }, { status: 404 });
    if (conversation.title === "New conversation") conversation.title = question.slice(0, 70);
    conversation.messages = [...(conversation.messages ?? []), { role: "user", content: question, sources: [] }, { role: "assistant", content: answer, sources }];
    conversation.lastMessageAt = new Date();
    await conversation.save();
    return Response.json({ success: true, answer, sources, conversationId: conversation._id.toString() }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("RAG chat error:", error);
    return Response.json({ success: false, message: error instanceof Error ? error.message : "Unable to process your question." }, { status: 500 });
  }
}

