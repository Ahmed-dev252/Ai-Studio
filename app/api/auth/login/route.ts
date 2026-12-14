
import { connectDB } from "@/lib/db/mongodb";
import User from "@/models/User";

import { loginSchema } from "@/schemas/auth.schema";
import { verifyPassword } from "@/lib/auth/password";
import { checkRateLimit, getClientAddress, rateLimitResponse } from "@/lib/security/rate-limit";

import {
  createSessionToken,
  setSessionCookie,
} from "@/lib/auth/session";


export async function POST(request: Request) {
  try {
    const contentLength = Number(request.headers.get("content-length") ?? 0);
    if (contentLength > 16 * 1024) {
      return Response.json({ success: false, message: "Login request is too large." }, { status: 413, headers: { "Cache-Control": "no-store" } });
    }
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        { success: false, message: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return Response.json(
        {
          success: false,
          message: "Please enter valid login details.",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { email, password } = result.data;

    const [emailLimit, addressLimit] = await Promise.all([
      checkRateLimit({ key: `login-email:${email}`, limit: 8, windowMs: 15 * 60 * 1000 }),
      checkRateLimit({ key: `login-ip:${getClientAddress(request)}`, limit: 60, windowMs: 15 * 60 * 1000 }),
    ]);
    if (!emailLimit.allowed || !addressLimit.allowed) {
      return rateLimitResponse(Math.max(emailLimit.retryAfterSeconds, addressLimit.retryAfterSeconds));
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
      return Response.json(
        { success: false, message: "Invalid login details." },
        { status: 400 }
      );
    }

    await connectDB();

    // Explicitly include the password hash.
    const user = await User.findOne({ email })
      .select("+passwordHash")
      .exec();

    if (!user || !user.isActive) {
      return Response.json(
        { success: false, message: "Invalid email or password." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const passwordIsValid = await verifyPassword(
      password,
      user.passwordHash
    );

    if (!passwordIsValid) {
      return Response.json(
        { success: false, message: "Invalid email or password." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Normalize legacy role values (for example, "admin ") before saving.
    // MongoDB records created outside this schema can contain surrounding spaces,
    // which would otherwise fail the role enum validation during login.
    const normalizedRole = String(user.role).trim().toLowerCase();
    user.role = normalizedRole === "admin" ? "admin" : "user";
    user.lastLoginAt = new Date();
    await user.save();

    const token = await createSessionToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    await setSessionCookie(token);

    return Response.json({
      success: true,
      message: "Login successful.",
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Login error:", error);

    return Response.json(
      { success: false, message: "Unable to login. Check server authentication and database configuration." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
