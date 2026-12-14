"use client";

import { ImagePlus, LoaderCircle } from "lucide-react";
import type { FormEvent } from "react";

export default function PromptForm({ prompt, onPromptChange, onSubmit, isLoading = false, disabled = false }: { prompt: string; onPromptChange: (value: string) => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; isLoading?: boolean; disabled?: boolean }) {
  return <form onSubmit={onSubmit} className="space-y-3"><label className="block space-y-2 text-sm font-medium">Prompt<textarea required maxLength={4000} value={prompt} onChange={(event) => onPromptChange(event.target.value)} rows={5} placeholder="Describe the image you want…" className="w-full rounded-xl border bg-background p-3 font-normal"/></label><button disabled={disabled || isLoading || !prompt.trim()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50">{isLoading ? <LoaderCircle size={17} className="animate-spin"/> : <ImagePlus size={17}/>}Generate image</button></form>;
}
