"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus, LoaderCircle, Sparkles } from "lucide-react";
import NextImage from "next/image";

type Model = { id: string; name: string; supportsAspectRatio?: boolean };
type ImageItem = { id: string; name: string; previewUrl: string; downloadUrl: string };
const ratios = ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4"];

export default function GeneratorStudio() {
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("");
  const [models, setModels] = useState<Model[]>([]);
  const [ratio, setRatio] = useState("1:1");
  const [images, setImages] = useState<ImageItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function loadImages() {
    const response = await fetch("/api/images?type=generated&limit=12", { cache: "no-store" });
    const data = await response.json();
    if (response.ok) setImages(data.images ?? []);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void Promise.all([fetch("/api/images/models").then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.message); setModels(d.models ?? []); setModel((d.models ?? [])[0]?.id ?? ""); }), loadImages()]).catch((e) => setError(e instanceof Error ? e.message : "Unable to initialize image generator."));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/images/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt, model, ...(models.find((item) => item.id === model)?.supportsAspectRatio ? { aspectRatio: ratio } : {}) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Generation failed.");
      setNotice("Image generated and saved to your library."); setPrompt(""); await loadImages();
    } catch (e) { setError(e instanceof Error ? e.message : "Image generation failed."); }
    finally { setLoading(false); }
  }
  return <div className="mx-auto grid max-w-7xl gap-8 xl:grid-cols-[minmax(320px,400px)_1fr]">
    <form onSubmit={submit} className="h-fit space-y-5 rounded-2xl border bg-card p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-primary/10 p-3 text-primary"><Sparkles/></div><div><h1 className="text-xl font-bold">AI image generator</h1><p className="text-sm text-muted-foreground">Create original images from a prompt.</p></div></div>
      <label className="block space-y-2 text-sm font-medium">Prompt<textarea required minLength={1} maxLength={4000} value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={6} placeholder="Describe the image you want to create…" className="w-full resize-y rounded-xl border bg-background p-3 font-normal outline-none focus:ring-2 focus:ring-primary"/><span className="text-xs text-muted-foreground">{prompt.length}/4000</span></label>
      <label className="block space-y-2 text-sm font-medium">Image model<select value={model} onChange={(e) => setModel(e.target.value)} className="w-full rounded-xl border bg-background p-3">{models.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="block space-y-2 text-sm font-medium">Aspect ratio<select value={ratio} onChange={(e) => setRatio(e.target.value)} className="w-full rounded-xl border bg-background p-3">{ratios.map((item) => <option key={item}>{item}</option>)}</select></label>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
      <button disabled={loading || !prompt.trim() || !model} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50">{loading ? <><LoaderCircle className="animate-spin" size={18}/>Generating…</> : <><ImagePlus size={18}/>Generate image</>}</button><p className="text-xs text-muted-foreground">Image providers may charge per generation through your OpenRouter account.</p>
    </form>
    <section className="space-y-4"><div><h2 className="text-lg font-semibold">Recent generations</h2><p className="text-sm text-muted-foreground">Generated images are saved privately in your image library.</p></div>{images.length ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{images.map((image) => <a key={image.id} href={image.downloadUrl} className="overflow-hidden rounded-2xl border bg-card"><NextImage src={image.previewUrl} alt={image.name} width={640} height={640} unoptimized className="aspect-square w-full object-cover"/><p className="truncate p-3 text-sm">{image.name}</p></a>)}</div> : <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed text-center text-muted-foreground"><ImagePlus size={30}/><p className="mt-3 text-sm">Your images will appear here.</p></div>}</section>
  </div>;
}
