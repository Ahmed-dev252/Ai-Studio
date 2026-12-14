import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db/mongodb";

type RateLimitOptions = { key: string; limit: number; windowMs: number };
type RateRecord = { _id: string; count: number; expiresAt: Date };

let indexPromise: Promise<string> | null = null;

function safeKey(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function checkRateLimit({ key, limit, windowMs }: RateLimitOptions) {
  await connectDB();
  const now = Date.now();
  const window = Math.floor(now / windowMs);
  const bucketId = `${safeKey(key)}:${window}`;
  const collection = mongoose.connection.collection<RateRecord>("rate_limits");

  indexPromise ??= collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((error: unknown) => {
    indexPromise = null;
    throw error;
  });
  await indexPromise;

  let record: RateRecord | null;
  try {
    record = await collection.findOneAndUpdate(
      { _id: bucketId },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 2) * windowMs) } },
      { upsert: true, returnDocument: "after" },
    );
  } catch (error) {
    // Simultaneous first requests may race on the deterministic _id.
    if (typeof error !== "object" || error === null || !("code" in error) || error.code !== 11000) throw error;
    record = await collection.findOneAndUpdate({ _id: bucketId }, { $inc: { count: 1 } }, { returnDocument: "after" });
  }

  const retryAfterSeconds = Math.max(1, Math.ceil(((window + 1) * windowMs - now) / 1000));
  return { allowed: (record?.count ?? limit + 1) <= limit, retryAfterSeconds };
}

export function rateLimitResponse(retryAfterSeconds: number) {
  return Response.json(
    { success: false, message: "Too many requests. Please wait and try again." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds), "Cache-Control": "no-store" } },
  );
}

export function getClientAddress(request: Request) {
  return request.headers.get("x-real-ip")?.trim()
    || request.headers.get("cf-connecting-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()
    || "unknown";
}
