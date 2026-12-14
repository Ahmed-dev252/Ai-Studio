import type { Metadata } from "next";
import UserManagement from "@/components/admin/UserManagement";
import { requireAdmin } from "@/lib/auth/auth-guard";

export const metadata: Metadata = { title: "User Management" };
// Admin authorization depends on the request session and is not prerenderable.
export const instant = false;

export default async function AdminUsersPage() {
  const admin = await requireAdmin();
  return <UserManagement currentAdminId={admin._id.toString()}/>;
}
