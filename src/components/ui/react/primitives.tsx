/* React twins of the Astro primitives: same classes, keep them in step. */
import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Minus, Plus } from "lucide-react";
import type { Finish } from "../../../data/finishes";

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

export function Button({ variant = "primary", className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "outline" | "on-ink" }) {
  return <button type="button" className={cx("btn", `btn-${variant}`, className)} {...rest} />;
}

export function IconButton({ label, variant = "plain", className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: "plain" | "surface" | "primary" | "on-ink" }) {
  return <button type="button" className={cx("icon-btn", variant !== "plain" && `icon-btn-${variant}`, className)} aria-label={label} {...rest} />;
}

export function Badge({ tone, className, children }: { tone: "new" | "bestseller" | "sale" | "stock" | "custom" | "soldout"; className?: string; children: ReactNode }) {
  return <span className={cx("badge", `badge-${tone}`, className)}>{children}</span>;
}

export function Field({ id, label, error, className, type = "text", ...rest }: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string }) {
  const [show, setShow] = useState(false);
  const password = type === "password";
  return (
    <div className={className}>
      <label className="sr-only" htmlFor={id}>{label}</label>
      <div className="flex gap-3">
        <input id={id} type={password && show ? "text" : type} className="field-input" aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...rest} />
        {password && <Button variant="outline" aria-controls={id} aria-pressed={show} onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</Button>}
      </div>
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export function Select({ label, options, className, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: string[] }) {
  return (
    <select className={cx("select", className)} aria-label={label} {...rest}>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  );
}

export function Stepper({ label, value, min = 1, max = 99, onChange }: { label: string; value: number; min?: number; max?: number; onChange: (value: number) => void }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <Button variant="outline" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={16} /></Button>
      <output aria-live="polite">{value}</output>
      <Button variant="outline" aria-label="Increase" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={16} /></Button>
    </div>
  );
}

export function ChoiceChips({ name, label, options, value, tone = "soft", onChange }: { name: string; label: string; options: { value: string; label: string; disabled?: boolean }[]; value: string; tone?: "soft" | "ink"; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value} className={`choice choice-${tone}`}>
          <input type="radio" name={name} value={option.value} checked={option.value === value} disabled={option.disabled} onChange={() => onChange(option.value)} />
          <span className="chip choice-face">{option.label}</span>
        </label>
      ))}
    </div>
  );
}

export function SwatchPicker({ name, finishes, value, onChange }: { name: string; finishes: Finish[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Finish">
      {finishes.map((finish) => (
        <label key={finish.id} className="choice swatch">
          <input type="radio" name={name} value={finish.id} checked={finish.id === value} onChange={() => onChange(finish.id)} />
          <span className="choice-face swatch">
            <span className="swatch-dot flex" style={{ "--swatch": finish.color } as React.CSSProperties} />
            <span className="swatch-name">{finish.name}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export function DimensionLine({ onInk, className, children }: { onInk?: boolean; className?: string; children: ReactNode }) {
  return <div className={cx("dimension", onInk && "dimension-on-ink", className)}><span>{children}</span></div>;
}

export function Price({ price, was, wasFirst }: { price: string; was?: string; wasFirst?: boolean }) {
  if (!price) return <p className="price-missing">Price unavailable</p>;
  return (
    <p className={cx("flex items-baseline gap-1 whitespace-nowrap", wasFirst && "flex-row-reverse")}>
      <span className={cx("price", was && "price-sale")}>{price}</span>
      {was && <s className="price-was"><span className="sr-only">Was </span>{was}</s>}
    </p>
  );
}
