"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { closeParams, useStore } from "@/lib/store";
import { useTheme } from "@/lib/theme";
import { places } from "@/data/places";
import { events } from "@/data/events";
import { deals } from "@/data/deals";
import PlaceSheet from "./sheets/PlaceSheet";
import EventSheet from "./sheets/EventSheet";
import DealModal from "./sheets/DealModal";
import * as I from "./icons";
import type { RideTarget } from "./map/Journey";

const MapCanvas = dynamic(() => import("./map/MapCanvas"), { ssr: false });

// Next 16.5's link prefetching hangs navigation in a static export, so it's off for the GitHub Pages build
const PREFETCH = !process.env.NEXT_PUBLIC_BASE_PATH;

const NAV = [
  { href: "/", label: "Ask", icon: I.Chat },
  { href: "/explore", label: "Explore", icon: I.Compass },
  { href: "/deals", label: "Deals", icon: I.Tag },
  { href: "/events", label: "Events", icon: I.Ticket },
  { href: "/flights", label: "Flights", icon: I.Plane },
];

type Sel = { kind: "place" | "event"; id: string } | null;

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const { toast, mapOpen, setMapOpen } = useStore();
  const panel = useRef<HTMLDivElement>(null);
  const full = pathname.startsWith("/deals");

  // what is open in the side sheet
  const placeId = sp.get("place");
  const eventId = sp.get("event");
  const dealId = sp.get("deal");
  const sel: Sel = placeId ? { kind: "place", id: placeId } : eventId ? { kind: "event", id: eventId } : null;

  // keep the old sheet around briefly so it can animate out
  const [shown, setShown] = useState<Sel>(sel);
  const [closing, setClosing] = useState(false);
  const selKey = sel ? `${sel.kind}:${sel.id}` : "";
  useEffect(() => {
    if (sel) {
      setShown(sel);
      setClosing(false);
    } else if (shown) {
      setClosing(true);
      const t = window.setTimeout(() => {
        setShown(null);
        setClosing(false);
      }, 260);
      return () => window.clearTimeout(t);
    }
  }, [selKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const place = shown?.kind === "place" ? places.find((p) => p.id === shown.id) : undefined;
  const event = shown?.kind === "event" ? events.find((e) => e.id === shown.id) : undefined;
  const target = sel ? (sel.kind === "place" ? places.find((p) => p.id === sel.id) : events.find((e) => e.id === sel.id)) : undefined;
  // "Directions" ride on the map; ends when the selection changes or closes
  const [ride, setRide] = useState<RideTarget | null>(null);
  useEffect(() => {
    if (ride && ride.id !== target?.id) setRide(null);
  }, [target?.id, ride]);
  const mapSel = target ? { id: target.id, lat: target.lat, lng: target.lng } : null;
  const deal = dealId ? deals.find((d) => d.id === dealId) : undefined;

  // scroll the panel back to top on tab change
  useLayoutEffect(() => {
    panel.current?.scrollTo({ top: 0 });
    setMapOpen(false);
  }, [pathname, setMapOpen]);

  // Esc closes whatever is open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (placeId || eventId || dealId)) closeParams();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [placeId, eventId, dealId]);

  const navIndex = Math.max(0, NAV.findIndex((n) => (n.href === "/" ? pathname === "/" : pathname.startsWith(n.href))));
  const directions = target ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${target.lat},${target.lng}`)}` : null;

  return (
    <div className="relative h-dvh overflow-hidden bg-bg">
      {/* ------------ left panel ------------ */}
      <div
        ref={panel}
        className={`thin-scroll absolute inset-y-0 left-0 z-10 overflow-x-hidden overflow-y-auto bg-bg transition-[width] duration-500 ease-out ${full ? "w-full" : "w-full lg:w-(--panel)"}`}
      >
        <div key={pathname} className="animate-rise min-h-full">
          {children}
        </div>
      </div>

      {/* ------------ map ------------ */}
      <aside
        aria-label="Map"
        className={`fixed inset-0 z-40 bg-bg transition-[transform,opacity] duration-500 ease-out lg:absolute lg:inset-y-0 lg:right-0 lg:left-(--panel) lg:z-0 lg:p-3 ${
          mapOpen ? "translate-y-0" : "translate-y-full lg:translate-y-0"
        } ${full ? "lg:pointer-events-none lg:translate-x-[30%] lg:opacity-0" : ""}`}
      >
        <MapCanvas selected={mapSel} ride={ride} onRideEnd={() => setRide(null)} />
        {directions && target && !ride && (
          <button
            onClick={() => setRide({ id: target.id, name: "name" in target ? target.name : target.title, lat: target.lat, lng: target.lng })}
            className="animate-rise absolute bottom-7 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-[13px] font-semibold text-bg shadow-[0_8px_20px_rgba(0,0,0,0.25)] transition-transform hover:scale-[1.03] lg:left-[calc(50%+210px)]"
          >
            <I.Navigate size={14} /> Directions
          </button>
        )}
        <button
          onClick={() => setMapOpen(false)}
          aria-label="Close map"
          className="absolute top-4 left-4 z-10 grid size-10 place-items-center rounded-full bg-[rgba(30,30,30,0.7)] text-white backdrop-blur lg:hidden"
        >
          <I.Close size={16} />
        </button>
      </aside>

      {/* ------------ detail sheet (floats over the map) ------------ */}
      {shown && (
        <div
          className={`fixed inset-x-0 top-[7vh] bottom-0 z-50 lg:absolute lg:inset-x-auto lg:top-4 lg:bottom-4 lg:left-[calc(var(--panel)+16px)] lg:w-[400px] ${
            closing ? "pointer-events-none opacity-0 transition-[opacity,transform] duration-200 lg:-translate-x-4" : "animate-sheet-up lg:animate-sheet"
          }`}
        >
          <div className="h-full overflow-hidden rounded-t-3xl bg-surface shadow-[0_22px_55px_oklch(0_0_0/0.34)] ring-1 ring-line lg:rounded-3xl">
            {place && <PlaceSheet key={place.id} p={place} />}
            {event && <EventSheet key={event.id} e={event} />}
          </div>
        </div>
      )}

      {deal && <DealModal key={deal.id} d={deal} />}

      {/* ------------ mobile map button ------------ */}
      {!full && !mapOpen && (
        <button
          onClick={() => setMapOpen(true)}
          className="fixed bottom-[92px] left-1/2 z-30 inline-flex h-10 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-bg shadow-[0_10px_30px_rgba(0,0,0,0.45)] lg:hidden"
        >
          <I.MapIcon size={16} /> Map
        </button>
      )}

      {/* ------------ dock ------------ */}
      <nav
        aria-label="Main"
        className={`fixed bottom-4 z-30 -translate-x-1/2 rounded-[30px] bg-dock p-1 shadow-[0_12px_40px_rgba(0,0,0,0.45)] light:shadow-[0_10px_30px_rgba(0,0,0,0.12)] ring-1 ring-line backdrop-blur-xl backdrop-saturate-150 transition-[left] duration-500 ease-out ${
          full ? "left-1/2" : "left-1/2 lg:left-[calc(var(--panel)/2)]"
        }`}
      >
        <div className="relative flex">
          <span
            aria-hidden
            className="absolute top-0 bottom-0 w-[64px] rounded-[26px] bg-dock-pill transition-transform duration-300 ease-[var(--ease-spring)] sm:w-[72px]"
            style={{ transform: `translateX(calc(${navIndex} * 100%))` }}
          />
          {NAV.map((n, i) => {
            const Icon = n.icon;
            return (
              <Link
                key={n.href}
                href={n.href}
                prefetch={PREFETCH}
                aria-current={i === navIndex ? "page" : undefined}
                className={`relative z-[1] grid h-[52px] w-[64px] place-items-center content-center gap-0.5 rounded-[26px] text-[10px] font-medium transition-colors sm:w-[72px] ${
                  i === navIndex ? "text-ink" : "text-ink/75 hover:text-ink"
                }`}
              >
                <Icon size={19} />
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ------------ toast ------------ */}
      <div
        role="status"
        className={`pointer-events-none fixed bottom-[92px] left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-bg shadow-[0_10px_30px_rgba(0,0,0,0.4)] transition-[opacity,transform] duration-300 ease-out ${
          toast ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        } ${full ? "" : "lg:left-[calc(var(--panel)/2)]"}`}
      >
        {toast}
      </div>
    </div>
  );
}

export function TopBar({ right }: { right?: React.ReactNode }) {
  const { say } = useStore();
  const { theme, toggle } = useTheme();
  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between bg-gradient-to-b from-bg from-70% to-transparent px-5 pt-1.5">
      <Link href="/" prefetch={PREFETCH} className="flex items-center gap-2.5" aria-label="Wander home">
        <I.Logo size={24} />
        <strong className="text-[22px] font-medium tracking-[-0.02em]">Wander</strong>
      </Link>
      <div className="flex items-center gap-2">
        {right}
        <button
          onClick={toggle}
          aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
          title={theme === "light" ? "Dark mode" : "Light mode"}
          className="grid size-10 place-items-center rounded-full bg-surface text-ink ring-1 ring-line transition-[background,transform] duration-150 hover:bg-card active:scale-95"
        >
          {theme && (
            <span key={theme} className="animate-pop">
              {theme === "light" ? <I.Moon /> : <I.Sun />}
            </span>
          )}
        </button>
        <button
          aria-label="Account menu, not signed in"
          onClick={() => say("Accounts are switched off in this demo")}
          className="avatar group grid size-10 place-items-center overflow-hidden rounded-full bg-[#dff4fa] ring-1 ring-black/5 transition-transform duration-200 active:scale-95"
        >
          <img src={`${process.env.NEXT_PUBLIC_BASE_PATH}/avatar/memoji.png`} alt="" width={34} height={34} className="avatar-head size-[34px]" />
        </button>
      </div>
    </header>
  );
}
