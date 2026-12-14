"use client";

import { Download, ImageUp, RotateCcw } from "lucide-react";

export default function EditorToolbar({ onUpload, onReset, downloadUrl, disabled = false }: { onUpload: () => void; onReset: () => void; downloadUrl?: string; disabled?: boolean }) {
  return <div className="flex flex-wrap gap-2"><button type="button" disabled={disabled} onClick={onUpload} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><ImageUp size={16}/>Upload image</button><button type="button" disabled={disabled} onClick={onReset} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><RotateCcw size={16}/>Reset</button>{downloadUrl && <a href={downloadUrl} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"><Download size={16}/>Download</a>}</div>;
}
