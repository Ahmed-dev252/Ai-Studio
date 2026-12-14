
import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalWithMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

// Initialize global MongoDB cache.
if (!globalWithMongoose.mongooseCache) {
  globalWithMongoose.mongooseCache = {
    conn: null,
    promise: null,
  };
}

const cached = globalWithMongoose.mongooseCache;

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing from .env.local");
  }

  // Return existing connection if available.
  if (cached.conn) {
    return cached.conn;
  }

  // Create only one connection promise.
  // Concurrent requests will reuse the same promise.
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      dbName: "ai_studio",
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    // Wait for the connection to complete.
    cached.conn = await cached.promise;

    return cached.conn;
  } catch (error) {
    // Reset cache if initial connection fails.
    cached.promise = null;
    cached.conn = null;

    console.error("MongoDB connection failed:", error);

    throw error;
  }
}

export default connectDB;
