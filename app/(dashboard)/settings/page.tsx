import type { Metadata } from "next";
import { CheckCircle2, CircleAlert, KeyRound, UserRound } from "lucide-react";
import { requireUser } from "@/lib/auth/auth-guard";

export const metadata: Metadata = { title: "Settings" };
// Account data is request-specific, so allow this page to wait for the session.
export const instant = false;

export default async function SettingsPage() {
  const user = await requireUser();
  const integrations = [
    { name: "MongoDB", ready: Boolean(process.env.MONGODB_URI), note: "Stores your account, conversations, and asset metadata." },
    { name: "OpenRouter", ready: Boolean(process.env.OPENROUTER_API_KEY), note: "Powers document chat and image generation/editing." },
    { name: "Pinecone", ready: Boolean(process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX), note: "Indexes document chunks for semantic retrieval." },
    { name: "Cloudflare R2", ready: Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET_NAME), note: "Stores uploaded documents and image assets privately." },
  ];
  return <section className="mx-auto max-w-5xl space-y-6"><div><h1 className="text-3xl font-bold">Settings</h1><p className="mt-2 text-sm text-muted-foreground">Account details and AI Studio service configuration.</p></div><article className="rounded-2xl border bg-card p-6"><div className="flex items-center gap-3"><UserRound className="text-primary"/><div><h2 className="font-semibold">Account</h2><p className="text-sm text-muted-foreground">Your signed-in workspace profile</p></div></div><dl className="mt-5 grid gap-4 sm:grid-cols-2"><div><dt className="text-xs text-muted-foreground">Name</dt><dd className="mt-1 text-sm font-medium">{user.name}</dd></div><div><dt className="text-xs text-muted-foreground">Email</dt><dd className="mt-1 text-sm font-medium">{user.email}</dd></div><div><dt className="text-xs text-muted-foreground">Role</dt><dd className="mt-1 text-sm font-medium capitalize">{user.role}</dd></div></dl></article><article className="rounded-2xl border bg-card p-6"><div className="flex items-center gap-3"><KeyRound className="text-primary"/><div><h2 className="font-semibold">Connected services</h2><p className="text-sm text-muted-foreground">Only configuration status is shown; secret values are never exposed.</p></div></div><div className="mt-5 divide-y">{integrations.map((integration) => <div key={integration.name} className="flex items-start gap-3 py-4"><span className={integration.ready ? "text-emerald-600" : "text-amber-600"}>{integration.ready ? <CheckCircle2 size={19}/> : <CircleAlert size={19}/>}</span><div className="flex-1"><p className="text-sm font-medium">{integration.name}<span className={`ml-2 text-xs ${integration.ready ? "text-emerald-700" : "text-amber-700"}`}>{integration.ready ? "Configured" : "Needs setup"}</span></p><p className="mt-1 text-xs text-muted-foreground">{integration.note}</p></div></div>)}</div></article></section>;
}
