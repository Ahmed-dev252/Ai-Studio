"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import NextImage from "next/image";
import { Download, ImageUp, LoaderCircle, RotateCcw, Sparkles, WandSparkles } from "lucide-react";

type ImageItem = { id: string; name: string; previewUrl: string; downloadUrl: string; assetType: string };
type EditModel = { id: string; name: string; supportsImageEditing?: boolean };

export default function EditorStudio() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<ImageItem[]>([]);
  const [selected, setSelected] = useState("");
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState("");
  const [models, setModels] = useState<EditModel[]>([]);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const active = images.find((image) => image.id === selected);
  const loadImages = useCallback(async (selectId?: string) => {
    const response = await fetch("/api/images?limit=60", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Unable to load images.");
    setImages(data.images ?? []);
    if (selectId) setSelected(selectId);
    else if (data.images?.length) setSelected((current) => current || data.images[0].id);
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void Promise.all([loadImages(), fetch("/api/images/models").then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not load image models."); const editable = (data.models ?? []).filter((item: EditModel) => item.supportsImageEditing); setModels(editable); setModel((current) => current || editable[0]?.id || ""); })]).catch((e) => setError(e.message)); }, 0); return () => window.clearTimeout(timer); }, [loadImages]);
  async function upload(file: File) {
    setBusy(true); setError("");
    try {
      const form = new FormData(); form.append("file", file);
      const response = await fetch("/api/images/upload", { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Upload failed.");
      await loadImages(data.image.id); setNotice("Image uploaded.");
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setBusy(false); }
  }
  function onFile(event: ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (file) void upload(file); event.target.value = ""; }
  async function saveAdjustments() {
    if (!active) return;
    setBusy(true); setError("");
    try {
      const image = new Image(); image.crossOrigin = "anonymous"; image.src = active.previewUrl;
      await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Could not load the image for editing.")); });
      const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas is unavailable.");
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
      ctx.drawImage(image, 0, 0);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not export the edited image.")), "image/png"));
      await upload(new File([blob], "adjusted-image.png", { type: "image/png" }));
      setNotice("Adjusted copy saved to your library.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not apply adjustments."); setBusy(false); }
  }
  async function aiEdit() {
    if (!selected || !prompt.trim()) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/images/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageId: selected, prompt, model }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "AI edit failed.");
      await loadImages(data.image.id); setPrompt(""); setNotice("AI-edited image saved as a new version.");
    } catch (e) { setError(e instanceof Error ? e.message : "AI edit failed."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto grid max-w-7xl gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
    <section className="space-y-4"><div><h1 className="text-2xl font-bold">Image editor</h1><p className="mt-2 text-sm text-muted-foreground">Upload an image, apply adjustments, or describe an AI edit.</p></div>
      <div className="flex min-h-[420px] items-center justify-center overflow-hidden rounded-2xl border bg-slate-950 p-4">{active ? <NextImage src={active.previewUrl} alt={active.name} width={1600} height={1200} unoptimized className="max-h-[70vh] max-w-full object-contain" style={{ filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)` }}/> : <div className="text-center text-slate-300"><ImageUp className="mx-auto"/><p className="mt-3 text-sm">Upload an image or choose one from your library.</p><button onClick={() => fileRef.current?.click()} className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900">Choose image</button></div>}</div>
      {active && <div className="flex flex-wrap items-center gap-3"><button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><ImageUp size={16}/>Upload another</button><a href={active.downloadUrl} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><Download size={16}/>Download original</a><button onClick={() => { setBrightness(100); setContrast(100); setSaturation(100); }} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><RotateCcw size={16}/>Reset adjustments</button></div>}
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile}/>
    </section>
    <aside className="space-y-5 rounded-2xl border bg-card p-5"><h2 className="font-semibold">Edit controls</h2>
      <div className="space-y-4">{([["Brightness", brightness, setBrightness], ["Contrast", contrast, setContrast], ["Saturation", saturation, setSaturation]] as const).map(([label, value, setter]) => <label key={label} className="block text-sm">{label}<span className="float-right text-muted-foreground">{value}%</span><input type="range" min="0" max="200" value={value} onChange={(e) => setter(Number(e.target.value))} className="mt-2 w-full"/></label>)}</div>
      <button disabled={!active || busy} onClick={() => void saveAdjustments()} className="w-full rounded-xl border px-4 py-2.5 text-sm font-medium disabled:opacity-50">Save adjusted copy</button>
      <div className="border-t pt-4"><h3 className="flex items-center gap-2 font-semibold"><WandSparkles size={17}/>AI edit</h3><p className="mt-1 text-xs text-muted-foreground">Changes are saved as a separate version.</p><textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} maxLength={4000} rows={4} placeholder="e.g. Replace the background with a quiet beach at sunset" className="mt-3 w-full rounded-xl border bg-background p-3 text-sm"/><select value={model} onChange={(e) => setModel(e.target.value)} className="mt-3 w-full rounded-xl border bg-background p-3 text-sm"><option value="">Select an edit-capable image model</option>{models.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button disabled={!active || !prompt.trim() || busy} onClick={() => void aiEdit()} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{busy ? <><LoaderCircle size={17} className="animate-spin"/>Working…</> : <><Sparkles size={17}/>Apply AI edit</>}</button></div>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
      <div className="border-t pt-4"><h3 className="mb-3 text-sm font-semibold">Your images</h3><div className="grid grid-cols-4 gap-2">{images.slice(0, 12).map((image) => <button key={image.id} onClick={() => { setSelected(image.id); setBrightness(100); setContrast(100); setSaturation(100); }} title={image.name} className={`overflow-hidden rounded-lg border-2 ${selected === image.id ? "border-primary" : "border-transparent"}`}><NextImage src={image.previewUrl} alt={image.name} width={300} height={300} unoptimized className="aspect-square w-full object-cover"/></button>)}</div><button onClick={() => fileRef.current?.click()} className="mt-3 w-full rounded-lg border px-3 py-2 text-sm">Upload image</button></div>
    </aside>
  </div>;
}
