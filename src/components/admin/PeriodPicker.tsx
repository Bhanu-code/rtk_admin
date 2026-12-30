import { useState } from "react";
import { inputCls } from "@/components/admin/ui";
import { Period, lastDays, toDay } from "@/utils/orders";

const thisYear = (): Period => ({ from: `${new Date().getFullYear()}-01-01`, to: toDay(new Date()) });

const PRESETS: { label: string; period: () => Period }[] = [
  { label: "Today", period: () => lastDays(1) },
  { label: "Last 7 days", period: () => lastDays(7) },
  { label: "Last 30 days", period: () => lastDays(30) },
  { label: "Last 90 days", period: () => lastDays(90) },
  { label: "This year", period: thisYear },
  { label: "All time", period: () => ({ from: "", to: "" }) },
];

const PeriodPicker = ({ initial, onChange }: { initial: string; onChange: (period: Period) => void }) => {
  const [choice, setChoice] = useState(initial);
  const [custom, setCustom] = useState<Period>(lastDays(30));

  const choose = (label: string) => {
    setChoice(label);
    onChange(PRESETS.find((p) => p.label === label)?.period() ?? custom);
  };
  const setCustomDay = (key: keyof Period, day: string) => {
    const next = { ...custom, [key]: day };
    setCustom(next);
    onChange(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select aria-label="Period" value={choice} onChange={(e) => choose(e.target.value)} className={`${inputCls} !w-auto`}>
        {PRESETS.map((p) => <option key={p.label}>{p.label}</option>)}
        <option>Custom dates</option>
      </select>
      {choice === "Custom dates" && (
        <>
          <input type="date" aria-label="From" value={custom.from} max={custom.to} onChange={(e) => setCustomDay("from", e.target.value)} className={`${inputCls} !w-auto`} />
          <input type="date" aria-label="To" value={custom.to} min={custom.from} onChange={(e) => setCustomDay("to", e.target.value)} className={`${inputCls} !w-auto`} />
        </>
      )}
    </div>
  );
};

export default PeriodPicker;
