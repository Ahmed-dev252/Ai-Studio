"use client";

const ratios = ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "4:5", "5:4"];
export default function StyleSelector({ value, onChange, disabled = false }: { value: string; onChange: (value: string) => void; disabled?: boolean }) {
  return <label className="block space-y-2 text-sm font-medium">Aspect ratio<select disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-xl border bg-background p-3">{ratios.map((ratio) => <option key={ratio} value={ratio}>{ratio}</option>)}</select></label>;
}
