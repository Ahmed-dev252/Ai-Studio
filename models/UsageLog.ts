
import mongoose, {
  Schema,
  type Model,
  type Types,
} from "mongoose";

export type UsageFeature =
  | "document-chat"
  | "embedding"
  | "image-generation"
  | "image-edit"
  | "ocr";

export type UsageProvider =
  | "openrouter"
  | "pinecone"
  | "r2"
  | "tesseract";

export interface UsageLogRecord {
  ownerId: Types.ObjectId;
  feature: UsageFeature;
  provider: UsageProvider;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  costUsd: number;
  status: "success" | "failed";
  requestId?: string;
  errorMessage?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const usageLogSchema = new Schema<UsageLogRecord>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    feature: {
      type: String,
      enum: [
        "document-chat",
        "embedding",
        "image-generation",
        "image-edit",
        "ocr",
      ],
      required: true,
    },

    provider: {
      type: String,
      enum: ["openrouter", "pinecone", "cloudinary", "tesseract"],
      required: true,
    },

    model: {
      type: String,
    },

    inputTokens: {
      type: Number,
      min: 0,
    },

    outputTokens: {
      type: Number,
      min: 0,
    },

    costUsd: {
      type: Number,
      min: 0,
      default: 0,
    },

    status: {
      type: String,
      enum: ["success", "failed"],
      required: true,
    },

    requestId: {
      type: String,
    },

    errorMessage: {
      type: String,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

usageLogSchema.index({ ownerId: 1, createdAt: -1 });
usageLogSchema.index({ feature: 1, createdAt: -1 });

const UsageLog =
  (mongoose.models.UsageLog as
    | Model<UsageLogRecord>
    | undefined) ??
  mongoose.model<UsageLogRecord>("UsageLog", usageLogSchema);

export default UsageLog;
