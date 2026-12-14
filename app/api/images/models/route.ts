import { getCurrentUser } from "@/lib/auth/auth-guard";
import { listImageModels } from "@/lib/ai/image-generation";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ success: false, message: "Authentication required." }, { status: 401 });
  const limit = await checkRateLimit({ key: `image-models:${user._id}`, limit: 30, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    return Response.json({ success: true, models: await listImageModels() }, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    console.error("Image model listing error:", error);
    return Response.json({ success: false, message: error instanceof Error ? error.message : "Unable to load models." }, { status: 502 });
  }
}
