"use client";

const sliders = ["brightness", "contrast", "saturation"] as const;
type FilterName = (typeof sliders)[number];
export default function FiltersPanel({ values, onChange }: { values: Record<FilterName, number>; onChange: (filter: FilterName, value: number) => void }) {
  return <section className="space-y-4"><h3 className="font-semibold">Adjustments</h3>{sliders.map((filter) => <label key={filter} className="block text-sm capitalize">{filter}<span className="float-right text-muted-foreground">{values[filter]}%</span><input type="range" min="0" max="200" value={values[filter]} onChange={(event) => onChange(filter, Number(event.target.value))} className="mt-2 w-full"/></label>)}</section>;
}
