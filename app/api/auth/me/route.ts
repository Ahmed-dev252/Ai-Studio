
import { getCurrentUser } from "@/lib/auth/auth-guard";

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return Response.json(
      {
        success: false,
        message: "Authentication required.",
      },
      { status: 401 }
    );
  }

  return Response.json({
    success: true,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      role: user.role,
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
