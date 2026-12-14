
import mongoose, {
  Schema,
  type Model,
  type Types,
} from "mongoose";

export type ImageAssetType =
  | "generated"
  | "edited"
  | "uploaded";

export interface ImageAssetRecord {
  ownerId: Types.ObjectId;
  assetType: ImageAssetType;
  originalName?: string;
  prompt?: string;
  editPrompt?: string;
  model?: string;
  storageProvider: "r2";
  storageBucket: string;
  storageKey: string;
  mimeType: string;
  width?: number;
  height?: number;
  parentAssetId?: Types.ObjectId;
  status: "ready" | "failed";
  createdAt?: Date;
  updatedAt?: Date;
}

const imageAssetSchema = new Schema<ImageAssetRecord>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    assetType: {
      type: String,
      enum: ["generated", "edited", "uploaded"],
      required: true,
    },

    originalName: {
      type: String,
      trim: true,
    },

    prompt: {
      type: String,
      maxlength: 5000,
    },

    editPrompt: {
      type: String,
      maxlength: 5000,
    },

    model: {
      type: String,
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

    mimeType: {
      type: String,
      enum: ["image/jpeg", "image/png", "image/webp"],
      required: true,
    },

    width: {
      type: Number,
      min: 1,
    },

    height: {
      type: Number,
      min: 1,
    },

    parentAssetId: {
      type: Schema.Types.ObjectId,
      ref: "ImageAsset",
    },

    status: {
      type: String,
      enum: ["ready", "failed"],
      default: "ready",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

imageAssetSchema.index({ ownerId: 1, createdAt: -1 });

const ImageAsset =
  (mongoose.models.ImageAsset as
    | Model<ImageAssetRecord>
    | undefined) ??
  mongoose.model<ImageAssetRecord>("ImageAsset", imageAssetSchema);

export default ImageAsset;
