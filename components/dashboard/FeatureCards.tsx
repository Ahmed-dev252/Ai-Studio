
import Link from "next/link";

import {
  MessageSquareText,
  ImagePlus,
  Images,
  ArrowUpRight,
  Palette,
  type LucideIcon,
} from "lucide-react";

type Feature = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  iconStyle: string;
  label: string;
};

const features: Feature[] = [
  {
    title: "RAG Chat",
    description:
      "Upload PDF documents and ask questions using your own AI assistant.",
    href: "/chat",
    icon: MessageSquareText,
    iconStyle: "bg-blue-50 text-blue-600",
    label: "Document assistant",
  },
  {
    title: "Social Post Studio",
    description: "Create platform-ready social posters with custom tone, AI copy and sample design directions.",
    href: "/social-post",
    icon: Palette,
    iconStyle: "bg-pink-50 text-pink-600",
    label: "Campaign creative",
  },
  {
    title: "Image Generator",
    description:
      "Turn your creative ideas into images using AI generation models.",
    href: "/image-generator",
    icon: ImagePlus,
    iconStyle: "bg-violet-50 text-violet-600",
    label: "Text to Image",
  },
  {
    title: "Image Editor",
    description:
      "Edit images, apply adjustments and experiment with AI-powered editing.",
    href: "/image-editor",
    icon: Images,
    iconStyle: "bg-emerald-50 text-emerald-600",
    label: "Photo Editing",
  },
];

export default function FeatureCards() {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">

      {features.map((feature) => {
        const Icon = feature.icon;

        return (
          <Link
            href={feature.href}
            key={feature.title}
            className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-200 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-slate-200/60"
          >

            <div className="flex items-start justify-between">

              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.iconStyle}`}>
                <Icon size={24} />
              </div>

              <ArrowUpRight
                size={20}
                className="text-slate-300 transition group-hover:text-violet-600"
              />

            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {feature.label}
            </p>

            <h3 className="mt-2 text-lg font-bold text-slate-900">
              {feature.title}
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-500">
              {feature.description}
            </p>

            <div className="mt-6 text-sm font-semibold text-violet-600">
              Open tool →
            </div>

          </Link>
        );
      })}

    </div>
  );
}
