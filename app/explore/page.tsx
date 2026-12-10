"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Kind, Place, places, cities } from "@/data/places";
import { openParam, useMapPins, useStore } from "@/lib/store";
import { TopBar } from "@/components/Shell";
import { Chip, Img, SectionHead, Segmented, Verified } from "@/components/ui";
import * as I from "@/components/icons";

type Tab = "all" | Kind;
const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "free", label: "Free" },
  { id: "hotspot", label: "Hotspots" },
  { id: "nightlife", label: "Nightlife" },
  { id: "food", label: "Food" },
];
const SECTIONS: { title: string; kind: Kind }[] = [
  { title: "Hotspots right now", kind: "hotspot" },
  { title: "Where to party", kind: "nightlife" },
  { title: "Free things to do", kind: "free" },
  { title: "Where to eat", kind: "food" },
];
const isFree = (p: Place) => /free|no cover/i.test(p.price);

export default function Explore() {
  const { city, setCity, setHoverId } = useStore();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [compact, setCompact] = useState(false);
  const [area, setArea] = useState<string | null>(null);
  const [freeOnly, setFreeOnly] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  useEffect(() => setArea(null), [city]);

  const inCity = useMemo(() => places.filter((p) => p.city === city), [city]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return inCity.filter((p) => {
      if (tab !== "all" && p.kind !== tab) return false;
      if (area && p.area !== area) return false;
      if (freeOnly && !isFree(p)) return false;
      if (verifiedOnly && !p.verified) return false;
      if (!t) return true;
      return [p.name, p.area, p.category, ...p.tags].join(" ").toLowerCase().includes(t);
    });
  }, [inCity, q, tab, area, freeOnly, verifiedOnly]);

  useMapPins(
    filtered.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, img: p.img, title: p.name, onPick: () => openParam("place", p.id) })),
  );

  const browsing = tab === "all" && !q.trim();
  const perks = filtered.filter((p) => p.perk);
  const verified = filtered.filter((p) => p.verified);
  const hover = (id: string | null) => () => setHoverId(id);

  return (
    <>
      <TopBar />
      <main className="px-5 pt-6 pb-36">
        <h1 className="font-serif text-[28px] leading-[1.05] font-medium">Explore {city}</h1>

        <div className="mt-4 grid gap-3">
          <label className="flex h-10 items-center gap-2.5 rounded-full bg-surface px-3 text-muted ring-1 ring-line-strong transition-shadow focus-within:ring-ink/60">
            <I.Search size={16} />
            <span className="sr-only">Search places</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Clubs, currywurst, a name or an area"
              className="h-full flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button aria-label="Clear" onClick={() => setQ("")} className="grid size-6 place-items-center rounded-full hover:bg-card">
                <I.Close size={13} />
              </button>
            )}
          </label>

          <div className="flex items-center justify-between gap-3">
            <Segmented items={TABS} value={tab} onChange={setTab} label="Kind of place" />
            <div role="radiogroup" aria-label="View" className="flex h-[42px] shrink-0 items-center gap-0.5 rounded-full bg-surface p-[3px] ring-1 ring-line">
              {[
                [false, "Normal view", <I.Cards key="c" size={15} />],
                [true, "Compact view", <I.ListIcon key="l" size={15} />],
              ].map(([v, l, icon]) => (
                <button
                  key={l as string}
                  role="radio"
                  aria-checked={compact === v}
                  aria-label={l as string}
                  onClick={() => setCompact(v as boolean)}
                  className={`grid h-7 w-[30px] place-items-center rounded-full transition-colors ${compact === v ? "bg-card text-ink" : "text-muted hover:text-ink"}`}
                >
                  {icon as React.ReactNode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FilterMenu
              city={city}
              setCity={setCity}
              areas={[...new Set(inCity.map((p) => p.area))].sort()}
              area={area}
              setArea={setArea}
              freeOnly={freeOnly}
              setFreeOnly={setFreeOnly}
              verifiedOnly={verifiedOnly}
              setVerifiedOnly={setVerifiedOnly}
            />
            {area && (
              <Chip on onClick={() => setArea(null)}>
                {area} <I.Close size={11} />
              </Chip>
            )}
            {freeOnly && (
              <Chip on onClick={() => setFreeOnly(false)}>
                Free only <I.Close size={11} />
              </Chip>
            )}
            {verifiedOnly && (
              <Chip on onClick={() => setVerifiedOnly(false)}>
                Verified <I.Close size={11} />
              </Chip>
            )}
          </div>
        </div>

        <div className="mt-8">
          {filtered.length === 0 && (
            <div className="grid place-items-center gap-3 py-16 text-center text-muted">
              <p>Nothing matches that in {city} yet.</p>
              <Chip
                onClick={() => {
                  setQ("");
                  setTab("all");
                  setArea(null);
                  setFreeOnly(false);
                  setVerifiedOnly(false);
                }}
              >
                Clear filters
              </Chip>
            </div>
          )}

          {browsing ? (
            <>
              {perks.length > 0 && (
                <section className="mb-9">
                  <SectionHead title="Free this week" right="See all" onRight={() => setTab("free")} />
                  {compact ? (
                    <div>
                      {perks.map((p) => (
                        <Row key={p.id} p={p} compact sub={`${p.perk!.title} · ${p.perk!.ends}`} onHover={hover} />
                      ))}
                    </div>
                  ) : (
                    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto px-5 pb-1">
                      {perks.map((p) => (
                        <PerkCard key={p.id} p={p} onHover={hover} />
                      ))}
                    </div>
                  )}
                </section>
              )}
              {SECTIONS.map((s) => {
                const items = filtered.filter((p) => p.kind === s.kind).slice(0, 6);
                if (!items.length) return null;
                return (
                  <section key={s.kind} className="mb-9">
                    <SectionHead title={s.title} right="See all" onRight={() => setTab(s.kind)} />
                    <div>
                      {items.map((p) => (
                        <Row key={p.id} p={p} compact={compact} onHover={hover} />
                      ))}
                    </div>
                  </section>
                );
              })}
              {verified.length > 0 && (
                <section className="mb-9">
                  <SectionHead title="Verified this week" />
                  <div>
                    {verified.map((p) => (
                      <Row key={p.id} p={p} compact={compact} verified onHover={hover} />
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            filtered.length > 0 && (
              <section>
                <SectionHead title={tab === "all" ? "Results" : TABS.find((t) => t.id === tab)!.label} right={`${filtered.length} places`} />
                <div>
                  {filtered.map((p) => (
                    <Row key={p.id} p={p} compact={compact} onHover={hover} />
                  ))}
                </div>
              </section>
            )
          )}
          <p className="mt-4 text-[11px] text-muted/70">Demo data: prices, hours and offers are illustrative.</p>
        </div>
      </main>
    </>
  );
}

function PerkCard({ p, onHover }: { p: Place; onHover: (id: string | null) => () => void }) {
  const { saved, toggleSaved } = useStore();
  const s = saved.has(p.id);
  return (
    <article
      onMouseEnter={onHover(p.id)}
      onMouseLeave={onHover(null)}
      className="group w-[252px] shrink-0 snap-start overflow-hidden rounded-2xl bg-surface ring-1 ring-line transition-transform duration-300 ease-out hover:-translate-y-0.5"
    >
      <button onClick={() => openParam("place", p.id)} className="relative block h-[189px] w-full overflow-hidden text-left" aria-label={p.name}>
        <Img src={p.img} w={520} h={390} className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-black/55" />
        {p.verified && (
          <span className="absolute top-3 left-3">
            <Verified />
          </span>
        )}
        <span className="absolute bottom-2.5 left-3 font-serif text-[38px] leading-none font-medium tracking-[-0.02em] text-white">{p.perk!.badge}</span>
      </button>
      <div className="flex min-h-[132px] flex-col px-3.5 pt-3 pb-3.5">
        <span className="flex items-center gap-2 text-[13px] font-medium">
          <Img src={p.img} w={60} h={60} className="size-5 shrink-0 rounded-full ring-1 ring-line" />
          <span className="truncate">{p.name}</span>
        </span>
        <h3 className="mt-1.5 text-sm leading-5 font-semibold">
          <button onClick={() => openParam("place", p.id)} className="text-left hover:underline hover:underline-offset-2">
            {p.perk!.title}
          </button>
        </h3>
        <p className="text-xs text-muted">
          {p.area} · {p.perk!.ends}
        </p>
        <div className="mt-auto flex items-end justify-between pt-3">
          <span>
            <strong className="block text-[15px] leading-5 font-semibold">€0</strong>
            {p.perk!.was ? <s className="text-xs text-muted">{p.perk!.was}</s> : <span className="text-xs text-muted">No ticket</span>}
          </span>
          <button
            onClick={() => toggleSaved(p.id)}
            className={`h-8 rounded-full px-3 text-[13px] font-semibold transition-colors ${s ? "bg-good-bg text-good" : "bg-card hover:bg-hover"}`}
          >
            {s ? "Saved" : "Save spot"}
          </button>
        </div>
      </div>
    </article>
  );
}

function Row({
  p,
  compact,
  sub,
  verified,
  onHover,
}: {
  p: Place;
  compact?: boolean;
  sub?: string;
  verified?: boolean;
  onHover: (id: string | null) => () => void;
}) {
  return (
    <button
      onClick={() => openParam("place", p.id)}
      onMouseEnter={onHover(p.id)}
      onMouseLeave={onHover(null)}
      className={`group flex w-full items-center text-left transition-opacity ${compact ? "gap-3 py-2" : "gap-[14px] py-3"}`}
    >
      <span className="relative shrink-0">
        <Img src={p.img} w={compact ? 112 : 200} h={compact ? 112 : 200} className={compact ? "size-14 rounded-[10px]" : "size-[88px] rounded-xl"} />
        {verified && !compact && (
          <span className="absolute -bottom-1.5 left-1.5 origin-bottom-left scale-[0.88]">
            <Verified ring />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] leading-[1.25] font-semibold tracking-[-0.15px] group-hover:underline group-hover:underline-offset-2">{p.name}</span>
        <span className="mt-0.5 block truncate text-[13px] text-soft">{sub ?? `${p.category} in ${p.area} · ${p.price}`}</span>
      </span>
    </button>
  );
}

function FilterMenu(props: {
  city: string;
  setCity: (c: string) => void;
  areas: string[];
  area: string | null;
  setArea: (a: string | null) => void;
  freeOnly: boolean;
  setFreeOnly: (b: boolean) => void;
  verifiedOnly: boolean;
  setVerifiedOnly: (b: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<null | "city" | "area" | "offers">(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) {
        setOpen(false);
        setSub(null);
      }
    };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);

  const item = "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] transition-colors hover:bg-card";
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium ring-1 ring-line transition-colors hover:bg-surface"
      >
        <I.Plus size={14} /> Add filter
      </button>
      {open && (
        <div className="animate-pop absolute top-10 left-0 z-30 w-60 rounded-2xl bg-surface p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-line">
          {sub === null ? (
            <>
              <p className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-muted">Add filter</p>
              {(
                [
                  ["city", "City", <I.Globe key="g" />],
                  ["area", "Area", <I.Pin key="p" size={14} />],
                  ["offers", "Offers", <I.Tag key="t" size={14} />],
                ] as const
              ).map(([k, l, icon]) => (
                <button key={k} className={item} onClick={() => setSub(k)}>
                  <span className="text-muted">{icon}</span>
                  <span className="flex-1 text-left">{l}</span>
                  <span className="text-muted">
                    <I.ChevronRight size={14} />
                  </span>
                </button>
              ))}
              <button className={item} onClick={() => props.setVerifiedOnly(!props.verifiedOnly)}>
                <span className="text-verified-ink">
                  <I.Check size={14} />
                </span>
                <span className="flex-1 text-left">Verified</span>
                <span className={`h-5 w-8 rounded-full p-0.5 transition-colors ${props.verifiedOnly ? "bg-verified" : "bg-card ring-1 ring-line"}`}>
                  <span className={`block size-4 rounded-full bg-white transition-transform ${props.verifiedOnly ? "translate-x-3" : ""}`} />
                </span>
              </button>
            </>
          ) : (
            <div className="animate-fade">
              <button onClick={() => setSub(null)} className="flex h-8 items-center gap-1 px-1.5 text-xs font-medium text-muted hover:text-ink">
                <I.Back size={14} /> {sub === "city" ? "City" : sub === "area" ? "Area" : "Offers"}
              </button>
              <div className="thin-scroll max-h-64 overflow-y-auto">
                {sub === "city" &&
                  cities.map((c) => (
                    <button
                      key={c.name}
                      className={item}
                      onClick={() => {
                        props.setCity(c.name);
                        setOpen(false);
                        setSub(null);
                      }}
                    >
                      <span className="flex-1 text-left">{c.name}</span>
                      {props.city === c.name && <span className="size-1.5 rounded-full bg-ink" />}
                    </button>
                  ))}
                {sub === "area" &&
                  props.areas.map((a) => (
                    <button
                      key={a}
                      className={item}
                      onClick={() => {
                        props.setArea(props.area === a ? null : a);
                        setOpen(false);
                        setSub(null);
                      }}
                    >
                      <span className="flex-1 text-left">{a}</span>
                      {props.area === a && <span className="size-1.5 rounded-full bg-ink" />}
                    </button>
                  ))}
                {sub === "offers" && (
                  <button
                    className={item}
                    onClick={() => {
                      props.setFreeOnly(!props.freeOnly);
                      setOpen(false);
                      setSub(null);
                    }}
                  >
                    <span className="flex-1 text-left">Free or no cover</span>
                    {props.freeOnly && <span className="size-1.5 rounded-full bg-ink" />}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
