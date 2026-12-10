"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { places, Place } from "@/data/places";
import { events, Ev, priceLabel } from "@/data/events";
import { deals } from "@/data/deals";
import { addDays, fmtShort, fmtTime, weekendRange } from "@/lib/dates";
import { openParam, Pin, useMapPins, useStore, useToday } from "@/lib/store";
import { fetchWeather, kindOf, label as wLabel } from "@/lib/weather";
import { TopBar } from "@/components/Shell";
import { Img } from "@/components/ui";
import * as I from "@/components/icons";

type Card = { kind: "place"; p: Place } | { kind: "event"; e: Ev };
type Msg = { role: "user"; text: string } | { role: "bot"; text: string; tool: string; cards: Card[]; done: boolean; ms: number };

const HEROES = ["Where next?", "Free tonight?", "Somewhere to dance?", "A place to eat?"];
const SUGGEST = [
  { label: "Clubs this weekend", icon: I.Music },
  { label: "Free things to do", icon: I.Tag },
  { label: "Lunch in Kreuzberg", icon: I.Fork },
  { label: "What's on this weekend?", icon: I.Ticket },
];

async function answer(q: string, city: string, today: Date, freeOnly: boolean): Promise<{ text: string; tool: string; cards: Card[] }> {
  const t = q.toLowerCase();
  const inCity = places.filter((p) => p.city === city && (!freeOnly || /free|no cover/i.test(p.price)));
  const evCity = events.filter((e) => e.city === city && (!freeOnly || priceLabel(e).startsWith("Free")));
  const [ws, we] = weekendRange(today);
  const area = [...new Set(inCity.map((p) => p.area))].find((a) => t.includes(a.toLowerCase()));
  const byArea = (ps: Place[]) => (area ? ps.filter((p) => p.area === area) : ps);
  const line = (p: Place) => `**${p.name}** (${p.area}): ${p.blurb.split(". ")[0].replace(/\.$/, "")}. ${p.price}.`;
  const eline = (e: Ev) => `**${e.title}**, ${fmtShort(addDays(today, e.day))} ${fmtTime(e.start)} at ${e.venue}. ${priceLabel(e)}.`;

  // "tell me about …"
  const named = [...events, ...places].find((x) => t.includes(("title" in x ? x.title : x.name).toLowerCase()));
  if (named) {
    if ("title" in named) {
      const e = named as Ev;
      return {
        tool: `Looked up ${e.title}`,
        text: `${e.about}\n\nIt's on ${fmtShort(addDays(today, e.day))} from ${fmtTime(e.start)} at ${e.venue} in ${e.area}. Tickets: ${e.tickets.map((x) => `${x.name} ${x.price ? `€${x.price}` : "free"}`).join(", ")}. Hosted by ${e.host}.\n\nWant me to find somewhere to eat nearby first?`,
        cards: [{ kind: "event", e }],
      };
    }
    const p = named as Place;
    return { tool: `Looked up ${p.name}`, text: `${p.blurb}\n\n${p.price}, ${p.hours}. ${p.tags.join(", ")}.`, cards: [{ kind: "place", p }] };
  }

  if (/weather|rain|cold|warm|snow|outside/.test(t)) {
    const c = inCity[0];
    const w = c ? await fetchWeather(c.lat, c.lng) : null;
    const wet = w && ["rain", "drizzle", "snow", "storm"].includes(kindOf(w.code));
    const picks = byArea(inCity).filter((p) => (wet ? /museum|club|food|hall|bar/i.test(p.category + p.kind) : p.tags.includes("Outdoors") || p.kind === "hotspot")).slice(0, 4);
    return {
      tool: `Checked the weather in ${city}`,
      text: `${w ? `It's ${w.temp}° and ${wLabel[kindOf(w.code)].toLowerCase()} in ${city} right now.` : ""} ${wet ? "I'd stay indoors:" : "Good enough to be outside:"}\n\n${picks.map(line).join("\n")}`,
      cards: picks.map((p) => ({ kind: "place", p })),
    };
  }
  if (/club|techno|party|dance|rave|night ?out|nightlife/.test(t)) {
    const evs = evCity.filter((e) => e.cat === "Parties" && e.day >= (/(weekend|saturday|friday)/.test(t) ? ws : 0)).slice(0, 3);
    const ps = byArea(inCity.filter((p) => p.kind === "nightlife")).slice(0, 3);
    return {
      tool: `Searched clubs and parties in ${city}`,
      text: `Big weekend for it. Parties worth planning around:\n\n${evs.map(eline).join("\n")}\n\nAnd clubs that are always a good bet:\n\n${ps.map(line).join("\n")}\n\nTip: Berlin doors are strict. Go in small groups, dress down, and don't take photos inside.`,
      cards: [...evs.map((e) => ({ kind: "event" as const, e })), ...ps.map((p) => ({ kind: "place" as const, p }))],
    };
  }
  if (/eat|food|brunch|lunch|dinner|kebab|currywurst|hungry|breakfast/.test(t)) {
    const ps = byArea(inCity.filter((p) => p.kind === "food")).concat(area ? [] : []).slice(0, 4);
    const fallback = ps.length ? ps : inCity.filter((p) => p.kind === "food").slice(0, 4);
    const brunch = deals.find((d) => d.id === "bottomless-brunch");
    return {
      tool: `Searched places to eat${area ? ` in ${area}` : ` in ${city}`}`,
      text: `${area && !ps.length ? `Not much in ${area} yet, but these are close: ` : ""}My picks:\n\n${fallback.map(line).join("\n")}${/brunch/.test(t) && brunch ? `\n\nThere's also a deal on: **${brunch.title}** at ${brunch.venue}, €${brunch.price} instead of €${brunch.was}.` : ""}`,
      cards: fallback.map((p) => ({ kind: "place", p })),
    };
  }
  if (/event|weekend|tonight|this week|concert|gig|comedy|market|what'?s on/.test(t)) {
    const lo = /tonight|today/.test(t) ? 0 : /weekend/.test(t) ? ws : 0;
    const hi = /tonight|today/.test(t) ? 0 : /weekend/.test(t) ? we : 6;
    const evs = evCity.filter((e) => e.day <= hi && e.day + (e.days ?? 1) - 1 >= lo).slice(0, 5);
    return {
      tool: `Found ${evs.length} events in ${city}`,
      text: evs.length ? `Here's what's on:\n\n${evs.map(eline).join("\n")}\n\nThe free ones fill up early, so get there on time.` : `Quiet on those dates. Try the Events tab for the full list.`,
      cards: evs.map((e) => ({ kind: "event", e })),
    };
  }
  if (/free|cheap|budget|broke/.test(t)) {
    const ps = byArea(inCity.filter((p) => p.kind === "free" || /free/i.test(p.price))).slice(0, 5);
    return {
      tool: `Searched free things to do in ${city}`,
      text: `Plenty to do for €0:\n\n${ps.map(line).join("\n")}`,
      cards: ps.map((p) => ({ kind: "place", p })),
    };
  }
  if (/stay|hotel|hostel|sleep|room/.test(t)) {
    const d = deals.filter((x) => x.cat === "Stays");
    return {
      tool: `Searched stays in ${city}`,
      text: `Stays aren't fully live in this demo yet, but there's a good deal: ${d.map((x) => `**${x.title}** at ${x.venue} for €${x.price} (usually €${x.was})`).join("; ")}. Open the Deals tab to claim it.`,
      cards: [],
    };
  }
  const ps = byArea(inCity.filter((p) => p.kind === "hotspot")).slice(0, 4);
  return {
    tool: `Searched hotspots in ${city}`,
    text: `Here's where people are going right now:\n\n${ps.map(line).join("\n")}\n\nAsk me about clubs, food, free things or what's on this weekend.`,
    cards: ps.map((p) => ({ kind: "place", p })),
  };
}

function Rich({ text }: { text: string }) {
  return (
    <div className="grid gap-2.5 text-[14px] leading-[1.6] text-ink/95">
      {text.split("\n").filter(Boolean).map((para, i) => (
        <p key={i}>
          {para.split(/(\*\*[^*]+\*\*)/).map((s, j) =>
            s.startsWith("**") ? (
              <strong key={j} className="font-semibold">
                {s.slice(2, -2)}
              </strong>
            ) : (
              s
            ),
          )}
        </p>
      ))}
    </div>
  );
}

export default function Ask() {
  const today = useToday();
  const sp = useSearchParams();
  const { city, setHoverId } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [nearMe, setNearMe] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [hero, setHero] = useState(0);
  const streaming = useRef<number | undefined>(undefined);
  const end = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const t = window.setInterval(() => setHero((h) => (h + 1) % HEROES.length), 2800);
    return () => window.clearInterval(t);
  }, []);

  const lastCards = [...msgs].reverse().find((m) => m.role === "bot" && m.cards.length) as Extract<Msg, { role: "bot" }> | undefined;
  const pins: Pin[] = useMemo(() => {
    const cards = lastCards?.cards ?? places.filter((p) => p.city === city && p.kind === "hotspot").map((p) => ({ kind: "place" as const, p }));
    return cards.map((c) =>
      c.kind === "place"
        ? { id: c.p.id, lat: c.p.lat, lng: c.p.lng, img: c.p.img, title: c.p.name, onPick: () => openParam("place", c.p.id) }
        : { id: c.e.id, lat: c.e.lat, lng: c.e.lng, img: c.e.img, title: c.e.title, onPick: () => openParam("event", c.e.id) },
    );
  }, [lastCards, city]);
  useMapPins(pins);

  const send = async (q: string) => {
    if (!q.trim() || !today) return;
    setInput("");
    const t0 = performance.now();
    setMsgs((m) => [...m, { role: "user", text: q }, { role: "bot", text: "", tool: "Thinking…", cards: [], done: false, ms: 0 }]);
    const a = await answer(q + (nearMe ? " near me" : ""), city, today, freeOnly);
    await new Promise((r) => setTimeout(r, 550));
    const ms = Math.round(performance.now() - t0);
    let i = 0;
    window.clearInterval(streaming.current);
    streaming.current = window.setInterval(() => {
      i = Math.min(a.text.length, i + 4);
      const done = i >= a.text.length;
      setMsgs((m) => {
        const copy = [...m];
        copy[copy.length - 1] = { role: "bot", text: a.text.slice(0, i), tool: a.tool, cards: done ? a.cards : [], done, ms };
        return copy;
      });
      if (done) window.clearInterval(streaming.current);
    }, 16);
  };

  // ?q= from "Ask Wander" buttons elsewhere
  useEffect(() => {
    const q = sp.get("q");
    if (q && today && !started.current) {
      started.current = true;
      send(q);
    }
  }, [sp, today]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [msgs]);

  const busy = msgs.length > 0 && msgs[msgs.length - 1].role === "bot" && !(msgs[msgs.length - 1] as any).done;
  const stop = () => {
    window.clearInterval(streaming.current);
    setMsgs((m) => {
      const c = [...m];
      const last = c[c.length - 1];
      if (last?.role === "bot") c[c.length - 1] = { ...last, done: true };
      return c;
    });
  };

  if (!msgs.length) {
    return (
      <>
        <TopBar />
        <main className="flex min-h-[calc(100dvh-60px)] flex-col justify-center px-5 pb-40">
          <h1 className="relative mb-6 h-10 text-center font-serif text-[34px] leading-10 font-medium">
            {HEROES.map((h, i) => (
              <span
                key={h}
                className={`absolute inset-0 transition-[opacity,transform,filter] duration-700 ease-out ${i === hero ? "translate-y-0 opacity-100 blur-0" : "translate-y-2 opacity-0 blur-[2px]"}`}
              >
                {h}
              </span>
            ))}
          </h1>
          <Composer
            value={input}
            setValue={setInput}
            onSend={() => send(input)}
            placeholder={`Ask about places in ${city}, or plan a night out`}
            nearMe={nearMe}
            setNearMe={setNearMe}
            freeOnly={freeOnly}
            setFreeOnly={setFreeOnly}
            tall
          />
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {SUGGEST.map((s) => (
              <button
                key={s.label}
                onClick={() => send(s.label)}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-surface px-3.5 text-[13px] font-medium text-soft ring-1 ring-line transition-colors hover:text-ink hover:ring-line-strong"
              >
                <s.icon size={14} /> {s.label}
              </button>
            ))}
          </div>
        </main>
      </>
    );
  }

  const first = msgs[0] as Extract<Msg, { role: "user" }>;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex h-[60px] items-center gap-2 bg-gradient-to-b from-bg from-70% to-transparent px-4">
        <button aria-label="Back" onClick={() => setMsgs([])} className="grid size-9 place-items-center rounded-full ring-1 ring-line hover:bg-surface">
          <I.Back size={16} />
        </button>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{first.text}</span>
        <button aria-label="New chat" onClick={() => setMsgs([])} className="grid size-9 place-items-center rounded-full ring-1 ring-line hover:bg-surface">
          <I.Edit size={15} />
        </button>
      </header>

      <main className="flex-1 px-5 pt-3 pb-48">
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="animate-rise mb-5 flex justify-end">
              <p className="max-w-[85%] rounded-[18px] bg-surface px-3.5 py-2 text-sm ring-1 ring-line">{m.text}</p>
            </div>
          ) : (
            <div key={i} className="animate-fade mb-8">
              <I.Logo size={18} />
              <div className="mt-3 inline-flex max-w-full items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs text-muted ring-1 ring-line">
                <span className={`size-1.5 shrink-0 rounded-full ${m.text ? "bg-[oklch(0.75_0.15_155)]" : "animate-pulse bg-[oklch(0.8_0.12_80)]"}`} />
                <span className="truncate">{m.tool}</span>
                {m.text && <span className="shrink-0 tabular-nums text-muted/70">{m.ms}ms</span>}
              </div>
              {!m.text ? (
                <div className="mt-4 flex gap-1">
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="size-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d * 120}ms` }} />
                  ))}
                </div>
              ) : (
                <div className="mt-3">
                  <Rich text={m.text} />
                </div>
              )}
              {m.done && m.cards.length > 0 && (
                <div className="no-scrollbar -mx-5 mt-4 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1">
                  {m.cards.map((c, j) => {
                    const id = c.kind === "place" ? c.p.id : c.e.id;
                    return (
                      <button
                        key={id}
                        onClick={() => openParam(c.kind, id)}
                        onMouseEnter={() => setHoverId(id)}
                        onMouseLeave={() => setHoverId(null)}
                        className="group animate-rise w-[180px] shrink-0 snap-start text-left"
                        style={{ animationDelay: `${j * 60}ms` }}
                      >
                        <Img src={c.kind === "place" ? c.p.img : c.e.img} w={360} h={260} className="aspect-[18/13] w-full rounded-xl ring-1 ring-line" />
                        <span className="mt-2 block truncate text-[13px] font-semibold group-hover:underline">{c.kind === "place" ? c.p.name : c.e.title}</span>
                        <span className="block truncate text-xs text-muted">
                          {c.kind === "place" ? `${c.p.category} · ${c.p.area}` : `${fmtShort(addDays(today!, c.e.day))} · ${c.e.venue}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ),
        )}
        <div ref={end} />
      </main>

      <div className="sticky bottom-[84px] z-20 px-4 pb-2">
        <Composer
          value={input}
          setValue={setInput}
          onSend={() => send(input)}
          placeholder="Ask a follow-up"
          nearMe={nearMe}
          setNearMe={setNearMe}
          freeOnly={freeOnly}
          setFreeOnly={setFreeOnly}
          busy={busy}
          onStop={stop}
        />
      </div>
    </div>
  );
}

function Composer(props: {
  value: string;
  setValue: (s: string) => void;
  onSend: () => void;
  placeholder: string;
  nearMe: boolean;
  setNearMe: (b: boolean) => void;
  freeOnly: boolean;
  setFreeOnly: (b: boolean) => void;
  tall?: boolean;
  busy?: boolean;
  onStop?: () => void;
}) {
  const tog = (on: boolean) =>
    `inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors ${on ? "bg-ink text-bg" : "text-soft ring-1 ring-line hover:text-ink"}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        props.onSend();
      }}
      className="rounded-[22px] bg-surface p-2.5 shadow-[0_10px_40px_rgba(0,0,0,0.25)] ring-1 ring-line transition-shadow focus-within:ring-line-strong"
    >
      <label className="sr-only" htmlFor="ask">
        Ask Wander
      </label>
      <textarea
        id="ask"
        value={props.value}
        onChange={(e) => props.setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            props.onSend();
          }
        }}
        rows={props.tall ? 2 : 1}
        placeholder={props.placeholder}
        className="w-full resize-none bg-transparent px-1.5 pt-1 text-[15px] text-ink outline-none placeholder:text-muted"
      />
      <div className="mt-1 flex items-center gap-1.5">
        <button type="button" onClick={() => props.setNearMe(!props.nearMe)} className={tog(props.nearMe)}>
          <I.Pin size={13} /> Near me
        </button>
        <button type="button" onClick={() => props.setFreeOnly(!props.freeOnly)} className={tog(props.freeOnly)}>
          <I.Tag size={13} /> Free only
        </button>
        <span className="flex-1" />
        {props.busy ? (
          <button type="button" aria-label="Stop" onClick={props.onStop} className="grid size-9 place-items-center rounded-full bg-ink text-bg">
            <I.Stop />
          </button>
        ) : (
          <button
            type="submit"
            aria-label="Send message"
            disabled={!props.value.trim()}
            className="grid size-9 place-items-center rounded-full bg-ink text-bg transition-[opacity,transform] active:scale-95 disabled:bg-card disabled:text-muted"
          >
            <I.Send size={17} />
          </button>
        )}
      </div>
    </form>
  );
}
