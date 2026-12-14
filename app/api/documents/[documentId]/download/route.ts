
import mongoose from "mongoose";

import { getCurrentUser } from "@/lib/auth/auth-guard";
import { connectDB } from "@/lib/db/mongodb";

import DocumentModel from "@/models/Document";
import { createR2DownloadUrl } from "@/lib/storage/r2";

type RouteContext = {
  params: Promise<{
    documentId: string;
  }>;
};

export async function GET(
  _request: Request,
  { params }: RouteContext
) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json(
      { success: false, message: "Authentication required." },
      { status: 401 }
    );
  }

  try {
    const { documentId } = await params;

    if (!mongoose.isValidObjectId(documentId)) {
      return Response.json(
        { success: false, message: "Invalid document ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const document = await DocumentModel.findOne({
      _id: documentId,
      ownerId: user._id,
    }).exec();

    if (!document) {
      return Response.json(
        { success: false, message: "Document not found." },
        { status: 404 }
      );
    }

    const downloadUrl = await createR2DownloadUrl({
      key: document.storageKey,
      contentType: document.mimeType,
      fileName: document.originalName,
      disposition: "attachment",
      expiresInSeconds: 300,
    });

    return Response.json({
      success: true,
      downloadUrl,
      expiresInSeconds: 300,
    });
  } catch (error) {
    console.error("Document download error:", error);

    return Response.json(
      { success: false, message: "Unable to create download URL." },
      { status: 500 }
    );
  }
}
