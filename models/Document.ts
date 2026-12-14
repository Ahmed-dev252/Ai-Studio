
import mongoose, {
  Schema,
  type Model,
  type Types,
} from "mongoose";

export type DocumentStatus =
  | "uploaded"
  | "processing"
  | "ready"
  | "failed";

export type ExtractionMethod =
  | "pdf-text"
  | "ocr"
  | "mixed"
  | "docx"
  | "txt"
  | "not-started";

export interface DocumentRecord {
  ownerId: Types.ObjectId;
  originalName: string;
  displayName?: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: "r2";
  storageBucket: string;
  storageKey: string;
  status: DocumentStatus;
  extractionMethod: ExtractionMethod;
  pageCount?: number;
  chunkCount: number;
  failureReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const documentSchema = new Schema<DocumentRecord>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    originalName: {
      type: String,
      required: true,
      trim: true,
    },

    displayName: {
      type: String,
      trim: true,
    },

    mimeType: {
      type: String,
      enum: [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain",
      ],
      required: true,
    },

    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },

    storageProvider: {
      type: String,
      enum: ["r2"],
      default: "r2",
      required: true,
    },

    storageBucket: {
      type: String,
      required: true,
    },

    storageKey: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["uploaded", "processing", "ready", "failed"],
      default: "uploaded",
    },

   extractionMethod: {
  type: String,
  enum: [
    "pdf-text",
    "ocr",
    "mixed",
    "docx",
    "txt",
    "not-started",
  ],
  default: "not-started",
},

    pageCount: {
      type: Number,
      min: 1,
    },

    chunkCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    failureReason: {
      type: String,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

documentSchema.index({ ownerId: 1, createdAt: -1 });
documentSchema.index({ ownerId: 1, status: 1 });

const DocumentModel =
  (mongoose.models.Document as Model<DocumentRecord> | undefined) ??
  mongoose.model<DocumentRecord>("Document", documentSchema);

export default DocumentModel;
