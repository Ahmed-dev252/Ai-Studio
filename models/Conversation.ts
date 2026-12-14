
import mongoose, {
  Schema,
  type Model,
  type Types,
} from "mongoose";

// Document source attached to an AI message.
export interface ConversationSource {
  id: string;
  title: string;
  documentId: string;
  pageNumber: number | null;
  chunkIndex: number | null;
  score: number;
  excerpt?: string;
}

// Individual chat message.
export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
  sources: ConversationSource[];
  createdAt?: Date;
}

// Complete conversation record.
export interface ConversationRecord {
  ownerId: Types.ObjectId;
  title: string;
  documentIds: Types.ObjectId[];
  messages?: ConversationMessage[];
  lastMessageAt?: Date;
  isArchived: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// Source schema.
const sourceSchema = new Schema<ConversationSource>(
  {
    id: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    documentId: {
      type: String,
      required: true,
    },
    pageNumber: {
      type: Number,
      default: null,
    },
    chunkIndex: {
      type: Number,
      default: null,
    },
    score: {
      type: Number,
      default: 0,
    },
    excerpt: {
      type: String,
      maxlength: 1000,
    },
  },
  {
    _id: false,
  }
);

// Message schema.
const messageSchema = new Schema<ConversationMessage>(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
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
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  }
);

// Main conversation schema.
const conversationSchema = new Schema<ConversationRecord>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
      default: "New conversation",
    },

    documentIds: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "Document",
        },
      ],
      default: [],
    },

    messages: {
      type: [messageSchema],
      default: [],
    },

    lastMessageAt: {
      type: Date,
      default: Date.now,
    },

    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

conversationSchema.index({
  ownerId: 1,
  lastMessageAt: -1,
});

const Conversation =
  (mongoose.models.Conversation as
    | Model<ConversationRecord>
    | undefined) ??
  mongoose.model<ConversationRecord>(
    "Conversation",
    conversationSchema
  );

export default Conversation;
