
import { deleteSessionCookie } from "@/lib/auth/session";


export async function POST() {
  await deleteSessionCookie();

  return Response.json({
    success: true,
    message: "Logged out successfully.",
  }, { headers: { "Cache-Control": "no-store" } });
}
