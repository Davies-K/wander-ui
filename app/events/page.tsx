"use client";

import { useMemo, useState } from "react";
import { Ev, EventCat, eventCats, events, priceLabel } from "@/data/events";
import { addDays, fmtShort, fmtTime, weekendRange } from "@/lib/dates";
import { openParam, useMapPins, useStore, useToday } from "@/lib/store";
import { TopBar } from "@/components/Shell";
import { Chip, Img, SectionHead, Segmented } from "@/components/ui";
import * as I from "@/components/icons";

type When = "today" | "weekend" | "week" | "all";
const WHEN: { id: When; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "weekend", label: "This weekend" },
  { id: "week", label: "Next 7 days" },
  { id: "all", label: "All" },
];

const span = (e: Ev): [number, number] => [e.day, e.day + (e.days ?? 1) - 1];
const overlaps = (e: Ev, a: number, b: number) => {
  const [s, t] = span(e);
  return s <= b && t >= a;
};

export default function Events() {
  const today = useToday();
  const { city, setHoverId } = useStore();
  const [when, setWhen] = useState<When>("weekend");
  const [cats, setCats] = useState<Set<EventCat>>(new Set());
  const [q, setQ] = useState("");

  const [ws, we] = today ? weekendRange(today) : [3, 5];
  const range: [number, number] = when === "today" ? [0, 0] : when === "weekend" ? [ws, we] : when === "week" ? [0, 6] : [0, 60];

  const inWhen = useMemo(() => events.filter((e) => e.city === city && overlaps(e, range[0], range[1])), [city, range[0], range[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const counts = useMemo(() => {
    const m = new Map<EventCat, number>();
    inWhen.forEach((e) => m.set(e.cat, (m.get(e.cat) ?? 0) + 1));
    return m;
  }, [inWhen]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const free = /\bfree\b/.test(t);
    const words = t.replace(/\bfree\b/, "").trim();
    return inWhen
      .filter((e) => (cats.size ? cats.has(e.cat) : true))
      .filter((e) => (free ? priceLabel(e).startsWith("Free") : true))
      .filter((e) => (!words ? true : [e.title, e.venue, e.area, e.cat, e.tag].join(" ").toLowerCase().includes(words)))
      .sort((a, b) => Math.max(a.day, range[0]) - Math.max(b.day, range[0]) || a.start.localeCompare(b.start));
  }, [inWhen, cats, q, range[0]]); // eslint-disable-line react-hooks/exhaustive-deps

  useMapPins(list.map((e) => ({ id: e.id, lat: e.lat, lng: e.lng, img: e.img, title: e.title, onPick: () => openParam("event", e.id) })));

  const title = WHEN.find((w) => w.id === when)!.label;
  const rangeLabel = today
    ? range[0] === range[1]
      ? addDays(today, range[0]).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
      : `${fmtShort(addDays(today, range[0]))} to ${addDays(today, Math.min(range[1], 13)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`
    : "";

  const toggle = (c: EventCat) =>
    setCats((s) => {
      const n = new Set(s);
      if (n.has(c)) n.delete(c);
      else n.add(c);
      return n;
    });

  return (
    <>
      <TopBar />
      <main className="px-5 pt-6 pb-36">
        <h1 className="font-serif text-[28px] leading-[1.05] font-medium">Events</h1>

        <label className="mt-4 flex h-10 items-center gap-2.5 rounded-full bg-surface px-3 text-muted ring-1 ring-line-strong transition-shadow focus-within:ring-ink/60">
          <I.Search size={16} />
          <span className="sr-only">What are you in the mood for?</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Free comedy this weekend"
            className="h-full flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
        </label>

        <Segmented items={WHEN} value={when} onChange={setWhen} label="When" stretch className="mt-3 w-full" />

        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Kinds of event">
          {eventCats
            .filter((c) => counts.get(c))
            .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0))
            .map((c) => (
              <Chip key={c} on={cats.has(c)} onClick={() => toggle(c)}>
                {c} · {counts.get(c)}
              </Chip>
            ))}
        </div>

        <section className="mt-8">
          <SectionHead title={title} right={rangeLabel} />
          {!today ? (
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i}>
                  <div className="shimmer aspect-[4/5] rounded-[14px]" />
                  <div className="shimmer mt-2 h-3 w-3/4 rounded" />
                </div>
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="grid place-items-center gap-3 py-16 text-center text-muted">
              <I.Ticket2 />
              <p>No events match in {city}.</p>
              {(cats.size > 0 || q) && (
                <Chip
                  onClick={() => {
                    setCats(new Set());
                    setQ("");
                  }}
                >
                  Clear filters
                </Chip>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-5 sm:grid-cols-3">
              {list.map((e, i) => {
                const d = addDays(today, Math.max(e.day, range[0]));
                const price = priceLabel(e);
                return (
                  <button
                    key={e.id}
                    onClick={() => openParam("event", e.id)}
                    onMouseEnter={() => setHoverId(e.id)}
                    onMouseLeave={() => setHoverId(null)}
                    className="group animate-rise text-left"
                    style={{ animationDelay: `${Math.min(i, 9) * 35}ms` }}
                  >
                    <span className="relative block">
                      <Img src={e.img} w={340} h={425} className="aspect-[4/5] w-full rounded-[14px] ring-1 ring-line transition-[box-shadow] duration-200 group-hover:ring-line-strong" />
                      <span className="absolute top-2 left-2 inline-flex h-5 items-center rounded-[5px] bg-white/90 px-2 text-[11px] leading-none font-medium text-[oklch(0.15_0_0)] backdrop-blur">
                        {fmtShort(d)}
                      </span>
                    </span>
                    <span className="mt-2 block truncate text-sm leading-[18px] font-medium">{e.title}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      {fmtTime(e.start)} · {e.venue}
                    </span>
                    <span className={`mt-0.5 block text-xs ${price.startsWith("Free") ? "text-good" : "text-soft"}`}>{price}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
        <p className="mt-6 text-[11px] text-muted/70">Demo events: dates move with today so the preview always looks current.</p>
      </main>
    </>
  );
}
