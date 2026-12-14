"use client";

import { useCallback, useEffect, useState } from "react";
export type ManagedDocument = { id: string; name: string; mimeType: string; sizeBytes: number; status: "uploaded" | "processing" | "ready" | "failed"; pageCount?: number | null; chunkCount: number; createdAt?: string };
export function useDocuments() {
  const [documents, setDocuments] = useState<ManagedDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    const response = await fetch("/api/documents", { cache: "no-store" }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Unable to load documents.");
    setDocuments(data.documents ?? []);
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { void refresh().catch((e) => setError(e.message)).finally(() => setIsLoading(false)); }, 0); return () => window.clearTimeout(timer); }, [refresh]);
  async function upload(file: File) {
    const form = new FormData(); form.append("file", file);
    const response = await fetch("/api/documents/upload", { method: "POST", body: form }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Upload failed."); await refresh(); return data.document as ManagedDocument;
  }
  async function process(id: string) {
    const response = await fetch(`/api/documents/${id}/process`, { method: "POST" }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Processing failed."); await refresh(); return data.result;
  }
  async function remove(id: string) {
    const response = await fetch(`/api/documents/${id}`, { method: "DELETE" }); const data = await response.json();
    if (!response.ok) throw new Error(data.message ?? "Delete failed."); await refresh();
  }
  return { documents, isLoading, error, refresh, upload, process, remove };
}
