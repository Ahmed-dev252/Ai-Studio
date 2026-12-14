
import mongoose from "mongoose";

import { connectDB } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/auth-guard";

import DocumentModel from "@/models/Document";
import { deleteR2Object } from "@/lib/storage/r2";
import { deleteDocumentChunks } from "@/lib/vector/pinecone";

type RouteContext = {
  params: Promise<{
    documentId: string;
  }>;
};

// DELETE /api/documents/[documentId]
export async function DELETE(
  _request: Request,
  { params }: RouteContext
) {
  try {
    // 1. Authenticate the current user.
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

    // 2. Get document ID from route parameters.
    const { documentId } = await params;

    // 3. Validate MongoDB ObjectId.
    if (!mongoose.isValidObjectId(documentId)) {
      return Response.json(
        {
          success: false,
          message: "Invalid document ID.",
        },
        { status: 400 }
      );
    }

    // 4. Connect to MongoDB.
    await connectDB();

    // 5. Find document belonging to authenticated user.
    const document = await DocumentModel.findOne({
      _id: documentId,
      ownerId: user._id,
    })
      .select("_id storageKey status chunkCount")
      .exec();

    if (!document) {
      return Response.json(
        {
          success: false,
          message: "Document not found.",
        },
        { status: 404 }
      );
    }

    // 6. Delete Pinecone vectors only if
    // the document has been processed or may contain vectors.
    if (
      document.status !== "uploaded" ||
      document.chunkCount > 0
    ) {
      await deleteDocumentChunks({
        ownerId: user._id.toString(),
        documentId: document._id.toString(),
      });
    }

    // 7. Delete original file from Cloudflare R2.
    await deleteR2Object(document.storageKey);

    // 8. Delete document metadata from MongoDB.
    const result = await DocumentModel.deleteOne({
      _id: document._id,
      ownerId: user._id,
    }).exec();

    if (result.deletedCount !== 1) {
      return Response.json(
        {
          success: false,
          message: "Document metadata could not be deleted.",
        },
        { status: 500 }
      );
    }

    // 9. Return success response.
    return Response.json({
      success: true,
      message: "Document and related data deleted successfully.",
      documentId: document._id.toString(),
    });
  } catch (error) {
    console.error("Document deletion error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to delete document.",
      },
      { status: 500 }
    );
  }
}
