"use client";

import { useCallback, useEffect, useState } from "react";
export type ManagedImage = { id: string; name: string; assetType: "generated" | "edited" | "uploaded"; previewUrl: string; downloadUrl: string; mimeType: string; createdAt: string };
export function useImages(type?: ManagedImage["assetType"]) {
  const [images, setImages] = useState<ManagedImage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const response = await fetch(`/api/images?limit=60${type ? `&type=${type}` : ""}`, { cache: "no-store" }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Unable to load images."); setImages(data.images ?? []);
  }, [type]);
  useEffect(() => { const timer = window.setTimeout(() => { void refresh().catch((e) => setError(e.message)).finally(() => setIsLoading(false)); }, 0); return () => window.clearTimeout(timer); }, [refresh]);
  async function upload(file: File) {
    const form = new FormData(); form.append("file", file); const response = await fetch("/api/images/upload", { method: "POST", body: form }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Image upload failed."); await refresh(); return data.image as { id: string };
  }
  async function generate(input: { prompt: string; model?: string; aspectRatio?: string }) {
    const response = await fetch("/api/images/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Generation failed."); await refresh(); return data.image as { id: string };
  }
  async function edit(input: { imageId: string; prompt: string; model?: string }) {
    const response = await fetch("/api/images/edit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Image editing failed."); await refresh(); return data.image as { id: string };
  }
  async function remove(id: string) {
    const response = await fetch(`/api/images/${id}`, { method: "DELETE" }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Image deletion failed."); setImages((items) => items.filter((image) => image.id !== id));
  }
  return { images, isLoading, error, refresh, upload, generate, edit, remove };
}
