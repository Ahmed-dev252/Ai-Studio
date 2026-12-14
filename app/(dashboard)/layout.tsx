
import type { ReactNode } from "react";

import MainLayout from "@/components/layout/MainLayout";
import { requireUser } from "@/lib/auth/auth-guard";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Redirect unauthenticated users to /login.
  const user = await requireUser();

  return (
    <MainLayout user={{ name: user.name, email: user.email, role: user.role }}>
      {children}
    </MainLayout>
  );
}
