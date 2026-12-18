import { labels } from "./i18n"; import type { Locale } from "../shared/contracts";
export const COUNTS = [5, 10, 15, 20] as const;
export type Count = (typeof COUNTS)[number];
export function CountPicker({ lang, value, onChange }: { lang: Locale; value: Count; onChange: (n: Count) => void }) {
  return (<label className="timing count"><span>{labels[lang][17]}</span><select aria-label={labels[lang][17]} value={value} onChange={(e) => onChange(Number(e.target.value) as Count)}>{COUNTS.map((n) => (<option key={n} value={n}>{n}</option>))}</select></label>);
}
