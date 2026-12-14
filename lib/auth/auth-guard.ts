
import { redirect } from "next/navigation";

import { connectDB } from "@/lib/db/mongodb";
import User from "@/models/User";

import { getSession } from "./session";

// Get the currently authenticated user.
export async function getCurrentUser() {
  const session = await getSession();

  if (!session) {
    return null;
  }

  await connectDB();

  const user = await User.findById(session.userId)
    .select("name email avatarUrl role isActive")
    .exec();

  if (!user || !user.isActive) {
    return null;
  }

  return user;
}

// Redirect unauthenticated users to login.
export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

// Redirect authenticated non-admin users away from administrative pages.
export async function requireAdmin() {
  const user = await requireUser();

  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  return user;
}
