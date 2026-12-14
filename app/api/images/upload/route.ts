
import { connectDB } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/auth-guard";

import ImageAsset from "@/models/ImageAsset";

import {
  uploadBufferToR2,
  deleteR2Object,
} from "@/lib/storage/r2";

import {
  validateImageFile,
  UploadValidationError,
} from "@/lib/storage/upload";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json(
      {
        success: false,
        message: "Please login before uploading images.",
      },
      { status: 401 }
    );
  }

  const limit = await checkRateLimit({ key: `image-upload:${user._id}`, limit: 30, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);

  let uploadedKey: string | null = null;

  try {
    const maxBytes =
      Number(process.env.MAX_IMAGE_UPLOAD_MB ?? 10) *
      1024 *
      1024;

    const contentLength = Number(
      request.headers.get("content-length") ?? 0
    );

    if (!Number.isFinite(contentLength) || contentLength <= 0 || contentLength > maxBytes + 1024 * 1024) {
      return Response.json(
        {
          success: false,
          message: "Image request is too large.",
        },
        { status: 413 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return Response.json(
        {
          success: false,
          message: "Please select an image.",
        },
        { status: 400 }
      );
    }

    const validated = await validateImageFile(file);

    await connectDB();

    const uploaded = await uploadBufferToR2({
      buffer: validated.buffer,
      ownerId: user._id.toString(),
      category: "images",
      contentType: validated.mimeType,
      extension: validated.extension,
    });

    uploadedKey = uploaded.key;

    const image = await ImageAsset.create({
      ownerId: user._id,
      assetType: "uploaded",
      originalName: validated.originalName,

      storageProvider: "r2",
      storageBucket: uploaded.bucket,
      storageKey: uploaded.key,

      mimeType: validated.mimeType,
      status: "ready",
    });

    return Response.json(
      {
        success: true,
        message: "Image uploaded successfully.",
        image: {
          id: image._id.toString(),
          name: image.originalName,
          mimeType: image.mimeType,
          createdAt: image.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (uploadedKey) {
      try {
        await deleteR2Object(uploadedKey);
      } catch (cleanupError) {
        console.error("R2 cleanup error:", cleanupError);
      }
    }

    if (error instanceof UploadValidationError) {
      return Response.json(
        {
          success: false,
          message: error.message,
        },
        { status: error.statusCode }
      );
    }

    console.error("Image upload error:", error);

    return Response.json(
      {
        success: false,
        message: "Image upload failed.",
      },
      { status: 500 }
    );
  }
}
