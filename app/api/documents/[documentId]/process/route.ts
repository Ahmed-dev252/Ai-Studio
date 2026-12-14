
import mongoose from "mongoose";

import { connectDB } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { processDocumentForRag } from "@/lib/rag/ingestion";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(
  _request: Request,
  { params }: {
    params: Promise<{ documentId: string }>;
  }
) {
  // 1. Verify user session.
  const user = await getCurrentUser();

  if (!user) {
    return Response.json(
      {
        success: false,
        message: "Authentication required.",
      },
      { status: 401 }
    );
  }

  const limit = await checkRateLimit({ key: `document-process:${user._id}`, limit: 20, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);

  try {
    // 2. Get document ID from route.
    const { documentId } = await params;

    if (!mongoose.isValidObjectId(documentId)) {
      return Response.json(
        {
          success: false,
          message: "Invalid document ID.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    // 3. Process only the authenticated user's document.
    const result = await processDocumentForRag({
      documentId,
      ownerId: user._id.toString(),
    });

    return Response.json({
      success: true,
      message: "Document processed successfully.",
      result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Document processing failed.";

    console.error("Document processing error:", error);

    const status =
      message === "Document not found."
        ? 404
        : message.includes("already processing")
          ? 409
          : 500;

    return Response.json(
      {
        success: false,
        message,
      },
      { status }
    );
  }
}
