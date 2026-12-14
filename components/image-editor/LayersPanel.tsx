"use client";

export type EditorLayer = { id: string; name: string; visible?: boolean };
export default function LayersPanel({ layers, activeId, onSelect }: { layers: EditorLayer[]; activeId?: string; onSelect: (id: string) => void }) {
  return <section className="space-y-2"><h3 className="font-semibold">Image versions</h3>{layers.length ? layers.map((layer) => <button key={layer.id} type="button" onClick={() => onSelect(layer.id)} className={`block w-full truncate rounded-lg border px-3 py-2 text-left text-sm ${activeId === layer.id ? "border-primary bg-primary/5" : ""}`}>{layer.name}</button>) : <p className="text-sm text-muted-foreground">No saved image versions.</p>}</section>;
}
