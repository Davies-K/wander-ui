"use client";

import { useMemo, useState } from "react";
import { Deal, DealCat, dealCats, deals, discount, fmtEur } from "@/data/deals";
import { openParam, useMapPins } from "@/lib/store";
import { TopBar } from "@/components/Shell";
import { Img, LineTabs, Verified } from "@/components/ui";
import * as I from "@/components/icons";

const PRICE = [
  { id: "u15", label: "Under €15", f: (d: Deal) => d.price < 15 },
  { id: "15-30", label: "€15 to €30", f: (d: Deal) => d.price >= 15 && d.price <= 30 },
  { id: "30-60", label: "€30 to €60", f: (d: Deal) => d.price > 30 && d.price <= 60 },
  { id: "o60", label: "Over €60", f: (d: Deal) => d.price > 60 },
];
const DISC = [
  { id: "20", label: "20% off or more", f: (d: Deal) => discount(d) >= 20 },
  { id: "30", label: "30% off or more", f: (d: Deal) => discount(d) >= 30 },
  { id: "50", label: "Half price or more", f: (d: Deal) => discount(d) >= 50 },
];
const ENDS = [
  { id: "1", label: "Ends today", f: (d: Deal) => d.endsIn <= 1 },
  { id: "2", label: "Ends by tomorrow", f: (d: Deal) => d.endsIn <= 2 },
  { id: "7", label: "Ends this week", f: (d: Deal) => d.endsIn <= 7 },
];
const CITIES = [...new Set(deals.map((d) => d.city))];
const SORTS = ["Biggest discount", "Lowest price", "Ending soon"] as const;

export default function Deals() {
  const [cat, setCat] = useState<"All" | DealCat>("All");
  const [q, setQ] = useState("");
  const [verified, setVerified] = useState(false);
  const [price, setPrice] = useState<string | null>(null);
  const [disc, setDisc] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const [ends, setEnds] = useState<string | null>(null);
  const [sort, setSort] = useState<(typeof SORTS)[number]>("Biggest discount");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useMapPins([]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const under = t.match(/under\s*€?\s*(\d+)/);
    const words = t.replace(/under\s*€?\s*\d+/, "").replace(/\bin\b/g, "").trim();
    const r = deals.filter((d) => {
      if (cat !== "All" && d.cat !== cat) return false;
      if (verified && !d.verified) return false;
      if (price && !PRICE.find((x) => x.id === price)!.f(d)) return false;
      if (disc && !DISC.find((x) => x.id === disc)!.f(d)) return false;
      if (city && d.city !== city) return false;
      if (ends && !ENDS.find((x) => x.id === ends)!.f(d)) return false;
      if (under && d.price > Number(under[1])) return false;
      if (words && !words.split(/\s+/).every((w) => [d.title, d.venue, d.cat, d.city, d.area].join(" ").toLowerCase().includes(w))) return false;
      return true;
    });
    return r.sort((a, b) =>
      sort === "Lowest price" ? a.price - b.price : sort === "Ending soon" ? a.endsIn - b.endsIn : discount(b) - discount(a),
    );
  }, [cat, q, verified, price, disc, city, ends, sort]);

  const Radio = ({ group, items, value, set }: { group: string; items: { id: string; label: string }[]; value: string | null; set: (v: string | null) => void }) => (
    <fieldset className="mt-6">
      <legend className="mb-2 text-xs font-semibold">{group}</legend>
      <div role="radiogroup" className="grid gap-1">
        {items.map((it) => (
          <button
            key={it.id}
            role="radio"
            aria-checked={value === it.id}
            onClick={() => set(value === it.id ? null : it.id)}
            className="flex h-7 items-center gap-2.5 text-left text-xs text-soft transition-colors hover:text-ink"
          >
            <span className={`grid size-4 place-items-center rounded-full ring-1 transition-colors ${value === it.id ? "ring-ink" : "ring-line-strong"}`}>
              <span className={`size-2 rounded-full bg-ink transition-transform duration-200 ${value === it.id ? "scale-100" : "scale-0"}`} />
            </span>
            {it.label}
          </button>
        ))}
      </div>
    </fieldset>
  );

  const filters = (
    <div>
      <button onClick={() => setVerified((v) => !v)} className="flex items-center gap-2.5 text-xs font-medium" role="switch" aria-checked={verified}>
        <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${verified ? "bg-verified" : "bg-card ring-1 ring-line"}`}>
          <span className={`block size-4 rounded-full bg-white shadow transition-transform duration-200 ${verified ? "translate-x-4" : ""}`} />
        </span>
        Verified only
      </button>
      <div className="mt-5 border-t border-line" />
      <Radio group="Price" items={PRICE} value={price} set={setPrice} />
      <Radio group="Discount" items={DISC} value={disc} set={setDisc} />
      <Radio group="City" items={CITIES.map((c) => ({ id: c, label: c }))} value={city} set={setCity} />
      <Radio group="Ends" items={ENDS} value={ends} set={setEnds} />
    </div>
  );

  return (
    <div className="mx-auto max-w-[1240px]">
      <TopBar />
      <main className="px-5 pt-6 pb-36">
        <h1 className="font-serif text-[28px] leading-[1.05] font-medium">Deals</h1>
        <label className="mt-4 flex h-10 items-center gap-2.5 rounded-full bg-surface px-3 text-muted ring-1 ring-line-strong focus-within:ring-ink/60">
          <I.Search size={16} />
          <span className="sr-only">Search deals</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try brunch under €30 in Mitte"
            className="h-full flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>
        <div className="mt-4 border-b border-line">
          <LineTabs items={dealCats} value={cat} onChange={setCat} />
        </div>

        <div className="mt-7 flex gap-10">
          <aside className="hidden w-[190px] shrink-0 md:block">
            <div className="sticky top-20">{filters}</div>
          </aside>

          <div className="min-w-0 flex-1">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-baseline gap-2">
                <span className="font-serif text-[22px] font-medium">{cat === "All" ? "All deals" : cat}</span>
                <span className="text-xs text-muted">
                  {list.length} deals, {sort.toLowerCase()} first
                </span>
              </p>
              <div className="flex items-center gap-2">
                <button onClick={() => setFiltersOpen((o) => !o)} className="h-9 rounded-full px-3.5 text-xs font-medium ring-1 ring-line md:hidden">
                  Filters
                </button>
                <label className="relative">
                  <span className="sr-only">Sort</span>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as (typeof SORTS)[number])}
                    className="h-9 appearance-none rounded-full bg-surface pr-9 pl-3.5 text-xs font-medium text-ink ring-1 ring-line outline-none"
                  >
                    {SORTS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted">
                    <I.ChevronDown size={14} />
                  </span>
                </label>
              </div>
            </div>
            {filtersOpen && <div className="animate-pop mb-6 rounded-2xl bg-surface p-4 ring-1 ring-line md:hidden">{filters}</div>}

            {list.length === 0 ? (
              <p className="py-20 text-center text-muted">No deals match those filters.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {list.map((d, i) => (
                  <DealCard key={d.id} d={d} i={i} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function DealCard({ d, i }: { d: Deal; i: number }) {
  return (
    <article
      className="group animate-rise overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition-transform duration-300 ease-out hover:-translate-y-0.5"
      style={{ animationDelay: `${Math.min(i, 11) * 30}ms` }}
    >
      <button onClick={() => openParam("deal", d.id)} className="relative block aspect-[4/3] w-full overflow-hidden" aria-label={d.title}>
        <Img src={d.img} w={560} h={420} tint={d.tint} className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-black/55" />
        {d.verified && (
          <span className="absolute top-3 left-3">
            <Verified />
          </span>
        )}
        <span className="absolute bottom-2.5 left-3 font-serif text-[36px] leading-none font-medium tracking-[-0.02em] text-white">{discount(d)}% off</span>
      </button>
      <div className="flex min-h-[132px] flex-col px-3.5 pt-3 pb-3.5">
        <span className="flex items-center gap-2 text-[13px] font-medium">
          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-card text-[8.5px] font-semibold ring-1 ring-line">
            {d.venue
              .split(" ")
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()}
          </span>
          <span className="truncate">{d.venue}</span>
        </span>
        <h3 className="mt-1.5 text-sm leading-5 font-semibold">
          <button onClick={() => openParam("deal", d.id)} className="text-left hover:underline hover:underline-offset-2">
            {d.title}
          </button>
        </h3>
        <p className="text-xs text-muted">
          {d.area} · Ends in {d.endsIn} {d.endsIn === 1 ? "day" : "days"}
        </p>
        <div className="mt-auto flex items-end justify-between pt-3">
          {d.price > 0 ? (
            <span>
              <strong className="block text-[15px] leading-5 font-semibold">{fmtEur(d.price)}</strong>
              <s className="text-xs text-muted">{fmtEur(d.was)}</s>
            </span>
          ) : (
            <span className="text-xs text-soft">In store</span>
          )}
          <button onClick={() => openParam("deal", d.id)} className="h-8 rounded-full bg-card px-3 text-[13px] font-semibold transition-colors hover:bg-hover">
            Get deal
          </button>
        </div>
      </div>
    </article>
  );
}
