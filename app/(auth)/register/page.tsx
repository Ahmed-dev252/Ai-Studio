import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "Registration managed by an administrator" };

export default function RegisterPage() {
  return <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-200/40"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-700"><ShieldCheck size={26}/></span><h1 className="mt-5 text-2xl font-bold text-slate-900">Accounts are managed by an administrator</h1><p className="mt-3 text-sm leading-6 text-slate-500">Self-registration is turned off. Contact your AI Studio administrator to receive an account.</p><Link href="/login" className="mt-6 inline-flex rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700">Go to login</Link></section></main>;
}
