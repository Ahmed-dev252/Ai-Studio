"use client";

export type GalleryFile = { id: string; name: string; mimeType: string; sizeBytes: number; status: string };
export default function FileGallery({ files }: { files: GalleryFile[] }) {
  if (!files.length) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No documents have been uploaded.</p>;
  return <div className="grid gap-3 md:grid-cols-2">{files.map((file) => <article key={file.id} className="flex items-center gap-3 rounded-xl border bg-card p-4"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{file.name}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{file.status} · {(file.sizeBytes / 1048576).toFixed(2)} MB</p></div><span className="text-xs text-muted-foreground">{file.mimeType.split("/").pop()}</span></article>)}</div>;
}
