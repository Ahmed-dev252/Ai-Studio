"use client";

import { LoaderCircle, Sparkles } from "lucide-react";

export default function AIEditPanel({ prompt, onPromptChange, onSubmit, isLoading = false, disabled = false, error }: { prompt: string; onPromptChange: (value: string) => void; onSubmit: () => void; isLoading?: boolean; disabled?: boolean; error?: string }) {
  return <section className="space-y-3"><h3 className="font-semibold">AI edit</h3><textarea value={prompt} onChange={(event) => onPromptChange(event.target.value)} maxLength={4000} rows={4} placeholder="Describe the image changes…" className="w-full rounded-xl border bg-background p-3 text-sm"/>{error && <p role="alert" className="text-sm text-red-600">{error}</p>}<button type="button" disabled={disabled || isLoading || !prompt.trim()} onClick={onSubmit} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{isLoading ? <LoaderCircle size={17} className="animate-spin"/> : <Sparkles size={17}/>}Apply AI edit</button></section>;
}
