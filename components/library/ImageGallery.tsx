"use client";

import NextImage from "next/image";
import { Download } from "lucide-react";
export type GalleryImage = { id: string; name: string; previewUrl: string; downloadUrl?: string; assetType?: string };
export default function ImageGallery({ images, onSelect, selectedId }: { images: GalleryImage[]; onSelect?: (image: GalleryImage) => void; selectedId?: string }) {
  if (!images.length) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No images to show yet.</p>;
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{images.map((image) => <article key={image.id} className={`overflow-hidden rounded-xl border bg-card ${selectedId === image.id ? "ring-2 ring-primary" : ""}`}><button type="button" onClick={() => onSelect?.(image)} className="block w-full"><NextImage src={image.previewUrl} alt={image.name} width={640} height={640} unoptimized className="aspect-square w-full object-cover"/><span className="block truncate p-3 text-left text-sm">{image.name}</span></button>{image.downloadUrl && <a href={image.downloadUrl} className="mx-3 mb-3 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs"><Download size={14}/>Download</a>}</article>)}</div>;
}
