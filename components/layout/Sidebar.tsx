"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Bot, FileText, Image, Images, LayoutDashboard, MessageSquareText, Palette, Settings, Sparkles, Menu, Users, X, type LucideIcon } from "lucide-react";

type NavItem = { label: string; href: string; icon: LucideIcon };
const groups: { label: string; items: NavItem[] }[] = [
  { label: "Workspace", items: [{ label: "Overview", href: "/dashboard", icon: LayoutDashboard }] },
  { label: "AI Studio", items: [{ label: "RAG Chat", href: "/chat", icon: MessageSquareText }, { label: "Documents", href: "/documents", icon: FileText }] },
  { label: "Create", items: [{ label: "Social Post", href: "/social-post", icon: Palette }, { label: "Image Generator", href: "/image-generator", icon: Sparkles }, { label: "Image Editor", href: "/image-editor", icon: Image }] },
  { label: "Your work", items: [{ label: "Library", href: "/library", icon: Images }, { label: "Settings", href: "/settings", icon: Settings }] },
];
const mobileItems = [groups[0].items[0], groups[1].items[0], groups[2].items[0], groups[1].items[1], groups[3].items[0]];
function NavLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const Icon = item.icon;
  const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
  return <Link href={item.href} aria-current={active ? "page" : undefined} className={"group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition " + (active ? "bg-violet-50 text-violet-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900")}>
    {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-violet-600"/>}<Icon size={18} className={active ? "text-violet-600" : "text-slate-400 group-hover:text-slate-600"}/><span>{item.label}</span>{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-600"/>}
  </Link>;
}

export default function Sidebar({ isAdmin = false }: { isAdmin?: boolean }) {
  const pathname = usePathname();
  const [showMore, setShowMore] = useState(false);
  const navGroups = isAdmin ? [...groups, { label: "Administration", items: [{ label: "Users", href: "/admin/users", icon: Users }] }] : groups;
  return <>
    <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col border-r border-slate-200/80 bg-white px-4 py-5 md:flex xl:w-[270px] xl:px-5">
      <Link href="/dashboard" className="mb-8 flex items-center gap-3 px-2"><div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-200"><Sparkles size={21}/></div><div><p className="text-[15px] font-bold tracking-tight text-slate-900">AI Studio</p><p className="mt-0.5 text-[11px] text-slate-400">Knowledge · Create · Edit</p></div></Link>
      <Link href="/chat" className="mb-6 flex items-center gap-3 rounded-2xl bg-slate-950 p-3.5 text-white shadow-lg shadow-slate-300/70 transition hover:-translate-y-0.5 hover:bg-violet-700"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10"><Bot size={18}/></span><span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">Ask your knowledge base</span><span className="mt-0.5 block text-[10px] text-white/60">Grounded answers with citations</span></span><span className="text-white/50">↗</span></Link>
      <nav className="flex-1 space-y-6 overflow-y-auto">{navGroups.map((group) => <div key={group.label}><p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{group.label}</p><div className="space-y-1">{group.items.map((item) => <NavLink key={item.href} item={item} pathname={pathname}/>)}</div></div>)}</nav>
      <div className="mt-5 rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-indigo-50 p-3.5"><div className="flex items-center gap-2 text-violet-700"><Sparkles size={15}/><span className="text-xs font-semibold">Creative workspace</span></div><p className="mt-1.5 text-[11px] leading-5 text-slate-500">Your documents and generated assets stay organized in one place.</p></div>
    </aside>
    <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-slate-200 bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),4px)] pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.06)] backdrop-blur md:hidden">{mobileItems.map((item) => { const Icon = item.icon; const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/")); return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={"flex flex-col items-center gap-1 py-1 text-[9px] font-medium " + (active ? "text-violet-700" : "text-slate-500")}><Icon size={18}/><span>{item.label === "Social Post" ? "Create" : item.label}</span></Link>; })}<button type="button" aria-expanded={showMore} onClick={() => setShowMore((open) => !open)} className="flex flex-col items-center gap-1 py-1 text-[9px] font-medium text-slate-500">{showMore ? <X size={18}/> : <Menu size={18}/>}<span>More</span></button>{showMore && <div className="absolute bottom-full right-2 mb-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">{navGroups.flatMap((group) => group.items).filter((item) => !mobileItems.some((mobile) => mobile.href === item.href)).map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} onClick={() => setShowMore(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-700 hover:bg-violet-50 hover:text-violet-700"><Icon size={17}/>{item.label}</Link>; })}</div>}</nav>
  </>;
}
