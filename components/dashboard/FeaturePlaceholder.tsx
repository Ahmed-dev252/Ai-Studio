
import Link from "next/link";

import {
  ArrowLeft,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

type FeaturePlaceholderProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  category: string;
};

export default function FeaturePlaceholder({
  title,
  description,
  icon: Icon,
  category,
}: FeaturePlaceholderProps) {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center text-center">

      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-50 text-violet-600">
        <Icon size={38} />
      </div>

      <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
        <Sparkles size={14} />
        {category}
      </div>

      <h1 className="mt-5 text-3xl font-bold text-slate-900">
        {title}
      </h1>

      <p className="mt-3 max-w-lg text-sm leading-7 text-slate-500">
        {description}
      </p>

      <div className="mt-8 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <p className="text-sm font-semibold text-slate-800">
          Development in progress
        </p>

        <p className="mt-1 text-xs text-slate-500">
          This feature will be implemented in its dedicated development phase.
        </p>
      </div>

      <Link
        href="/dashboard"
        className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-violet-600 hover:text-violet-800"
      >
        <ArrowLeft size={17} />
        Back to Dashboard
      </Link>

    </div>
  );
}
