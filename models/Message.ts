
import mongoose, {
  Schema,
  type Model,
  type Types,
} from "mongoose";

export type MessageRole = "user" | "assistant" | "system";

export interface MessageSource {
  documentId: Types.ObjectId;
  fileName: string;
  pageNumber?: number;
  chunkId: string;
  score: number;
}

export interface MessageRecord {
  ownerId: Types.ObjectId;
  conversationId: Types.ObjectId;
  role: MessageRole;
  content: string;
  sources: MessageSource[];
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const sourceSchema = new Schema<MessageSource>(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },

    fileName: {
      type: String,
      required: true,
    },

    pageNumber: {
      type: Number,
      min: 1,
    },

    chunkId: {
      type: String,
      required: true,
    },

    score: {
      type: Number,
      min: -1,
      max: 1,
      required: true,
    },
  },
  {
    _id: false,
  }
);

const messageSchema = new Schema<MessageRecord>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },

    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },

    content: {
      type: String,
      required: true,
    },

    sources: {
      type: [sourceSchema],
      default: [],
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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });

const Message =
  (mongoose.models.Message as Model<MessageRecord> | undefined) ??
  mongoose.model<MessageRecord>("Message", messageSchema);

export default Message;
