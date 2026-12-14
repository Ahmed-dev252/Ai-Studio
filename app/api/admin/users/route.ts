import mongoose from "mongoose";
import { connectDB } from "@/lib/db/mongodb";
import { getCurrentUser } from "@/lib/auth/auth-guard";
import { hashPassword } from "@/lib/auth/password";
import User from "@/models/User";
import { registerSchema } from "@/schemas/auth.schema";
import { checkRateLimit, rateLimitResponse } from "@/lib/security/rate-limit";

function isDuplicateKeyError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function GET() {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") return Response.json({ success: false, message: "Administrator access required." }, { status: 403 });
  try {
    await connectDB();
    const users = await User.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .select("name email role isActive createdAt lastLoginAt")
      .lean()
      .exec();
    return Response.json({ success: true, users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
    })) }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Admin user list error:", error);
    return Response.json({ success: false, message: "Unable to load users." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") return Response.json({ success: false, message: "Administrator access required." }, { status: 403 });
  const limit = await checkRateLimit({ key: `admin-create-user:${admin._id}`, limit: 30, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const body: unknown = await request.json().catch(() => null);
    const result = registerSchema.safeParse(body);
    if (!result.success) {
      return Response.json({ success: false, message: "Check the name, email, and password (at least 8 characters).", errors: result.error.flatten().fieldErrors }, { status: 400 });
    }
    const { name, email, password } = result.data;
    if (Buffer.byteLength(password, "utf8") > 72) {
      return Response.json({ success: false, message: "Password must be no more than 72 UTF-8 bytes." }, { status: 400 });
    }

    await connectDB();
    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash, role: "user", isActive: true });
    return Response.json({
      success: true,
      message: "User created. Share their sign-in email and temporary password securely.",
      user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role, isActive: user.isActive, createdAt: user.createdAt },
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (isDuplicateKeyError(error)) return Response.json({ success: false, message: "An account with this email already exists." }, { status: 409 });
    console.error("Admin user creation error:", error);
    return Response.json({ success: false, message: "Unable to create this user." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") return Response.json({ success: false, message: "Administrator access required." }, { status: 403 });
  try {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    const userId = typeof body?.userId === "string" ? body.userId : "";
    const hasRole = body && Object.hasOwn(body, "role");
    const hasActive = body && Object.hasOwn(body, "isActive");
    if (!mongoose.isValidObjectId(userId) || hasRole === hasActive || (hasRole && body?.role !== "admin" && body?.role !== "user") || (hasActive && typeof body?.isActive !== "boolean")) {
      return Response.json({ success: false, message: "Invalid user update." }, { status: 400 });
    }

    await connectDB();
    const target = await User.findById(userId).select("name email role isActive").exec();
    if (!target) return Response.json({ success: false, message: "User not found." }, { status: 404 });
    if (target._id.toString() === admin._id.toString()) {
      return Response.json({ success: false, message: "You cannot change your own role or access." }, { status: 400 });
    }

    const nextRole = hasRole ? body?.role : target.role;
    const nextActive = hasActive ? body?.isActive : target.isActive;
    if ((target.role === "admin" && target.isActive) && (nextRole !== "admin" || nextActive !== true)) {
      const otherActiveAdmins = await User.countDocuments({ _id: { $ne: target._id }, role: "admin", isActive: true }).exec();
      if (otherActiveAdmins === 0) return Response.json({ success: false, message: "At least one active administrator must remain." }, { status: 400 });
    }

    if (hasRole) target.role = body?.role as "admin" | "user";
    if (hasActive) target.isActive = body?.isActive as boolean;
    await target.save();
    return Response.json({ success: true, user: { id: target._id.toString(), name: target.name, email: target.email, role: target.role, isActive: target.isActive } }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Admin user update error:", error);
    return Response.json({ success: false, message: "Unable to update this user." }, { status: 500 });
  }
}
