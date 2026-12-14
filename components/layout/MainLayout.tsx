import type { ReactNode } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function MainLayout({ children, user }: { children: ReactNode; user: { name: string; email: string; role: "user" | "admin" } }) {
  return <div className="flex min-h-screen bg-[#f8f9fc]"><Sidebar isAdmin={user.role === "admin"}/><div className="min-w-0 flex-1"><Header user={user}/><main className="px-4 pb-24 pt-5 sm:px-6 md:px-8 md:pb-8 md:pt-7">{children}</main></div></div>;
}
