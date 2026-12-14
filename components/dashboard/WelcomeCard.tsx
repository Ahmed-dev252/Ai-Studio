
import Link from "next/link";
import {
  ArrowUpRight,
  Sparkles,
  WandSparkles,
} from "lucide-react";

export default function WelcomeCard() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 via-violet-600 to-indigo-700 p-7 text-white shadow-xl shadow-violet-200 md:p-10">

      {/* Decorative elements */}
      <div className="absolute -right-12 -top-16 h-64 w-64 rounded-full border border-white/10" />
      <div className="absolute -right-4 -top-8 h-48 w-48 rounded-full border border-white/10" />

      <div className="relative z-10 max-w-2xl">

        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium">
          <Sparkles size={14} />
          Your AI workspace
        </div>

        <h2 className="text-3xl font-bold leading-tight md:text-4xl">
          Create, Edit & Explore
          <br />
          with AI.
        </h2>

        <p className="mt-4 max-w-lg text-sm leading-7 text-violet-100 md:text-base">
          Your personal workspace for intelligent document
          conversations, creative image generation and
          powerful image editing.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">

          <Link
            href="/image-generator"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
          >
            <WandSparkles size={18} />
            Generate Image
            <ArrowUpRight size={16} />
          </Link>

          <Link
            href="/documents"
            className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Explore Documents
          </Link>

        </div>
      </div>
    </section>
  );
}
