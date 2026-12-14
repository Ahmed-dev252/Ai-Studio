import Link from "next/link";
import { ChevronDown, UserRound } from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";
import WorkspaceSearch from "./WorkspaceSearch";

export default function Header({ user }: { user: { name: string; email: string } }) {
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  return <header className="sticky top-0 z-30 flex h-[72px] items-center gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-6 md:px-8">
    <div className="min-w-0 flex-1"><WorkspaceSearch/></div>
    <div className="flex shrink-0 items-center gap-2 sm:gap-4"><Link href="/settings" aria-label="Account settings" className="group flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-50"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-100 to-indigo-100 text-xs font-bold text-violet-700 ring-1 ring-violet-200">{initials || <UserRound size={16}/>}</span><span className="hidden max-w-36 text-left sm:block"><span className="block truncate text-xs font-semibold text-slate-800">{user.name}</span><span className="block truncate text-[10px] text-slate-400">{user.email}</span></span><ChevronDown size={14} className="hidden text-slate-400 sm:block"/></Link><span className="hidden h-7 w-px bg-slate-200 sm:block"/><LogoutButton/></div>
  </header>;
}
