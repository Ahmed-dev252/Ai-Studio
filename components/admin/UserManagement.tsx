"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, LoaderCircle, Shield, ShieldCheck, UserCheck, UserPlus, UserX, Users } from "lucide-react";

type AdminUser = { id: string; name: string; email: string; role: "user" | "admin"; isActive: boolean; createdAt?: string };

export default function UserManagement({ currentAdminId }: { currentAdminId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadUsers() {
    const response = await fetch("/api/admin/users", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to load users.");
    setUsers(data.users as AdminUser[]);
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/users", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to load users.");
        if (!cancelled) setUsers(data.users as AdminUser[]);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Unable to load users.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to create user.");
      setName(""); setEmail(""); setPassword("");
      setNotice(data.message || "User created successfully.");
      await loadUsers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create user.");
    } finally {
      setSaving(false);
    }
  }

  async function updateUser(user: AdminUser, changes: { role: "user" | "admin" } | { isActive: boolean }) {
    if ("isActive" in changes && !changes.isActive && !window.confirm(`Remove ${user.name}'s access to AI Studio? Their saved work will be kept.`)) return;
    setUpdatingUserId(user.id); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/users", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: user.id, ...changes }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update user.");
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, ...data.user } : item));
      setNotice(`${user.name}'s account was updated.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to update user.");
    } finally {
      setUpdatingUserId("");
    }
  }

  return <div className="mx-auto max-w-6xl space-y-6">
    <header><div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-violet-700"><ShieldCheck size={15}/>Administration</div><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">User management</h1><p className="mt-2 text-sm text-slate-500">Create workspace accounts. Public self-registration is disabled.</p></header>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
      <form onSubmit={createUser} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><UserPlus size={19}/></span><div><h2 className="text-sm font-bold text-slate-900">Add a user</h2><p className="mt-1 text-xs text-slate-500">New accounts receive standard user access.</p></div></div>
        <label className="block space-y-1.5 text-xs font-semibold text-slate-700">Full name<input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50" placeholder="User name"/></label>
        <label className="block space-y-1.5 text-xs font-semibold text-slate-700">Email address<input required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50" placeholder="name@example.com"/></label>
        <label className="block space-y-1.5 text-xs font-semibold text-slate-700">Temporary password<input required type="password" minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50" placeholder="At least 8 characters"/><span className="block font-normal text-slate-400">Share it with the user securely.</span></label>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        {notice && <p role="status" className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-800"><Check size={15} className="mt-0.5 shrink-0"/>{notice}</p>}
        <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-50">{saving ? <LoaderCircle size={16} className="animate-spin"/> : <UserPlus size={16}/>}Create user</button>
      </form>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><Users size={18}/></span><div><h2 className="text-sm font-bold text-slate-900">Workspace users</h2><p className="mt-0.5 text-xs text-slate-500">{users.length} account{users.length === 1 ? "" : "s"} shown</p></div></div>
        {loading ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-400"><LoaderCircle size={16} className="animate-spin"/>Loading users</div> : users.length === 0 ? <p className="p-8 text-center text-sm text-slate-400">No accounts found.</p> : <div className="divide-y divide-slate-100">{users.map((user) => <div key={user.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5"><span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold " + (user.isActive ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-400")}>{user.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{user.name}{user.id === currentAdminId && <span className="ml-2 text-[10px] font-normal text-slate-400">You</span>}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div><span className={"rounded-full px-2 py-1 text-[10px] font-semibold " + (user.role === "admin" ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-600")}>{user.role === "admin" ? "Admin" : "User"}</span><span className={"rounded-full px-2 py-1 text-[10px] font-medium " + (user.isActive ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>{user.isActive ? "Active" : "Access removed"}</span>{user.id !== currentAdminId && <div className="flex w-full justify-end gap-2 sm:w-auto"><button type="button" disabled={Boolean(updatingUserId)} onClick={() => void updateUser(user, { role: user.role === "admin" ? "user" : "admin" })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-semibold text-slate-600 hover:border-violet-200 hover:text-violet-700 disabled:opacity-50" title={user.role === "admin" ? "Remove administrator role" : "Grant administrator role"}>{updatingUserId === user.id ? <LoaderCircle size={13} className="animate-spin"/> : user.role === "admin" ? <Shield size={13}/> : <ShieldCheck size={13}/>}<span>{user.role === "admin" ? "Make user" : "Make admin"}</span></button><button type="button" disabled={Boolean(updatingUserId)} onClick={() => void updateUser(user, { isActive: !user.isActive })} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-2 text-[10px] font-semibold text-slate-600 hover:border-red-200 hover:text-red-700 disabled:opacity-50" title={user.isActive ? "Remove user access" : "Restore user access"}>{user.isActive ? <UserX size={13}/> : <UserCheck size={13}/>}<span>{user.isActive ? "Remove access" : "Restore access"}</span></button></div>}</div>)}</div>}
      </section>
    </div>
  </div>;
}
