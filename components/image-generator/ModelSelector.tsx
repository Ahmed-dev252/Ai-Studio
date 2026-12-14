"use client";

export type ImageModelOption = { id: string; name: string };
export default function ModelSelector({ models, value, onChange, disabled = false }: { models: ImageModelOption[]; value: string; onChange: (id: string) => void; disabled?: boolean }) {
  return <label className="block space-y-2 text-sm font-medium">Image model<select disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border bg-background p-3">{models.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}</select></label>;
}
