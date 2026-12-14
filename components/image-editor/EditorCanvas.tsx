"use client";

import NextImage from "next/image";

export default function EditorCanvas({ src, alt = "Image preview", brightness = 100, contrast = 100, saturation = 100, className = "" }: { src?: string; alt?: string; brightness?: number; contrast?: number; saturation?: number; className?: string }) {
  if (!src) return <div className={`flex min-h-80 items-center justify-center rounded-2xl border border-dashed text-sm text-muted-foreground ${className}`}>Choose or upload an image to begin editing.</div>;
  return <div className={`flex min-h-80 items-center justify-center overflow-hidden rounded-2xl bg-slate-950 p-4 ${className}`}><NextImage src={src} alt={alt} width={1600} height={1200} unoptimized className="max-h-[70vh] max-w-full object-contain" style={{ filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)` }}/></div>;
}
