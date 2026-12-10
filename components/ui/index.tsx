"use client";

import { useLayoutEffect, useRef, useState } from "react";
import * as I from "../icons";

/* ---------- photo that fades in over a soft placeholder ---------- */
export function Img({
  src,
  w = 600,
  h,
  alt = "",
  className = "",
  tint,
  eager,
}: {
  src: string;
  w?: number;
  h?: number;
  alt?: string;
  className?: string;
  tint?: string;
  eager?: boolean;
}) {
  const [ok, setOk] = useState(false);
  const url = src.includes("unsplash") ? `${src}?w=${w}${h ? `&h=${h}` : ""}&q=72&auto=format&fit=crop` : src;
  return (
    // callers may pass `absolute` (fill a card); only default to `relative` otherwise, since both
    // on one element conflict and `relative` wins, collapsing the image to 0px high
    <span className={`${/\b(absolute|fixed)\b/.test(className) ? "" : "relative"} block overflow-hidden bg-card ${className}`} style={tint ? { background: tint } : undefined}>
      {!ok && !tint && <span className="shimmer absolute inset-0" />}
      <img
        src={url}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setOk(true)}
        ref={(el) => {
          if (el?.complete && el.naturalWidth) setOk(true);
        }}
        className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-500 ease-out ${ok ? "scale-100 opacity-100" : "scale-[1.03] opacity-0"}`}
      />
    </span>
  );
}

/* ---------- segmented tabs with a sliding pill ---------- */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  label,
  className = "",
  stretch,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
  stretch?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector<HTMLButtonElement>(`[data-id="${CSS.escape(value)}"]`);
    if (el) setInd({ x: el.offsetLeft, w: el.offsetWidth });
    const ro = new ResizeObserver(() => {
      const e = wrap.current?.querySelector<HTMLButtonElement>(`[data-id="${CSS.escape(value)}"]`);
      if (e) setInd({ x: e.offsetLeft, w: e.offsetWidth });
    });
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [value, items.length]);
  return (
    <div
      ref={wrap}
      role="tablist"
      aria-label={label}
      className={`no-scrollbar relative flex h-10 items-center overflow-x-auto rounded-full bg-surface p-1 ring-1 ring-line ${className}`}
    >
      {ind && (
        <span
          aria-hidden
          className="absolute top-1 bottom-1 rounded-full bg-bg ring-1 ring-line transition-[transform,width] duration-300 ease-out"
          style={{ transform: `translateX(${ind.x - 4}px)`, width: ind.w, left: 4 }}
        />
      )}
      {items.map((t) => (
        <button
          key={t.id}
          data-id={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`relative z-[1] h-8 shrink-0 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${stretch ? "flex-1" : "px-4"} ${value === t.id ? "text-ink-2" : "text-muted hover:text-ink"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- underline tabs (deals page) ---------- */
export function LineTabs<T extends string>({ items, value, onChange }: { items: T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="no-scrollbar flex gap-5 overflow-x-auto">
      {items.map((t) => (
        <button
          key={t}
          role="tab"
          aria-selected={t === value}
          onClick={() => onChange(t)}
          className={`relative shrink-0 pb-2 text-[13px] font-medium transition-colors ${t === value ? "text-ink" : "text-muted hover:text-ink"}`}
        >
          {t}
          <span className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-ink transition-transform duration-300 ease-out ${t === value ? "scale-x-100" : "scale-x-0"}`} />
        </button>
      ))}
    </div>
  );
}

export function Chip({ on, children, onClick, className = "" }: { on?: boolean; children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-[background,color,box-shadow] duration-150 active:scale-[0.97] ${
        on ? "bg-ink text-bg" : "text-soft ring-1 ring-line hover:bg-surface hover:text-ink"
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Btn({
  children,
  onClick,
  variant = "ghost",
  className = "",
  href,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "soft";
  className?: string;
  href?: string;
}) {
  const cls = `inline-flex h-11 items-center justify-center gap-2 rounded-full px-[18px] text-xs font-medium transition-[background,transform,color] duration-150 active:scale-[0.98] ${
    variant === "primary"
      ? "bg-ink text-bg ring-1 ring-ink hover:bg-ink-2"
      : variant === "soft"
        ? "bg-card text-ink hover:bg-hover"
        : "bg-surface text-ink ring-1 ring-line hover:bg-card"
  } ${className}`;
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {children}
      </a>
    );
  return (
    <button onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

export function Verified({ ring }: { ring?: boolean }) {
  return ring ? (
    <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-white pr-2 pl-1.5 text-xs font-medium text-[#1f1f1f] light:bg-card shadow-[0_0_0_2px_var(--color-bg)]">
      <span className="text-verified-ink">
        <I.Check />
      </span>
      Verified
    </span>
  ) : (
    <span className="inline-flex h-[22px] items-center gap-1 rounded-full bg-verified pr-2 pl-1.5 text-xs font-medium text-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_2px_6px_rgba(0,0,0,0.18)]">
      <span className="text-white/95 [&_path:last-child]:stroke-verified">
        <I.Check />
      </span>
      Verified
    </span>
  );
}

export function SectionHead({ title, right, onRight }: { title: string; right?: string; onRight?: () => void }) {
  return (
    <div className="mb-3 flex items-baseline justify-between">
      <h2 className="font-serif text-[22px] leading-[1.15] font-medium">{title}</h2>
      {right &&
        (onRight ? (
          <button onClick={onRight} className="py-1 text-sm font-medium text-soft transition-colors hover:text-ink">
            {right}
          </button>
        ) : (
          <span className="text-xs text-soft">{right}</span>
        ))}
    </div>
  );
}

export function Stepper({ value, onChange, min = 1, max = 9 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <div className="inline-flex h-11 items-center gap-1 rounded-full px-1 ring-1 ring-line">
      <button
        aria-label="Fewer"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="grid size-8 place-items-center rounded-full text-soft transition-colors hover:bg-card disabled:opacity-30"
      >
        <I.Minus size={14} />
      </button>
      <span className="w-6 text-center text-sm font-medium tabular-nums">{value}</span>
      <button
        aria-label="More"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="grid size-8 place-items-center rounded-full text-soft transition-colors hover:bg-card disabled:opacity-30"
      >
        <I.Plus size={14} />
      </button>
    </div>
  );
}

export const tagTone: Record<string, string> = {
  Party: "bg-[oklch(0.3_0.06_290)] text-[oklch(0.82_0.09_290)] light:bg-[oklch(0.95_0.03_290)] light:text-[oklch(0.45_0.13_290)]",
  Concert: "bg-[oklch(0.3_0.05_250)] text-[oklch(0.82_0.08_250)] light:bg-[oklch(0.95_0.03_250)] light:text-[oklch(0.45_0.12_250)]",
  Exhibition: "bg-[oklch(0.3_0.05_200)] text-[oklch(0.84_0.07_200)] light:bg-[oklch(0.95_0.03_200)] light:text-[oklch(0.45_0.09_200)]",
  Meetup: "bg-[oklch(0.3_0.06_290)] text-[oklch(0.82_0.09_290)] light:bg-[oklch(0.95_0.03_290)] light:text-[oklch(0.45_0.13_290)]",
  Market: "bg-[oklch(0.32_0.06_70)] text-[oklch(0.86_0.09_80)] light:bg-[oklch(0.95_0.04_80)] light:text-[oklch(0.48_0.1_70)]",
  Food: "bg-[oklch(0.32_0.06_60)] text-[oklch(0.86_0.09_70)] light:bg-[oklch(0.95_0.04_70)] light:text-[oklch(0.48_0.11_55)]",
  Comedy: "bg-[oklch(0.32_0.07_20)] text-[oklch(0.84_0.09_25)] light:bg-[oklch(0.95_0.03_25)] light:text-[oklch(0.5_0.14_25)]",
  Festival: "bg-[oklch(0.32_0.07_340)] text-[oklch(0.84_0.09_340)] light:bg-[oklch(0.95_0.03_340)] light:text-[oklch(0.48_0.14_340)]",
  Free: "bg-good-bg text-good",
};
export const tone = (t: string) => tagTone[t] ?? "bg-[oklch(0.3_0.05_160)] text-[oklch(0.85_0.08_160)] light:bg-[oklch(0.95_0.03_160)] light:text-[oklch(0.45_0.09_160)]";
