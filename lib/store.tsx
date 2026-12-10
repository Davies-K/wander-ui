"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

export type Pin = {
  id: string;
  lat: number;
  lng: number;
  img: string;
  title: string;
  sub?: string;
  onPick?: () => void;
};

export type Route = {
  from: { lat: number; lng: number; label: string; code: string; flag: string };
  to: { lat: number; lng: number; label: string; code: string; flag: string };
} | null;

export type Focus = {
  lat: number;
  lng: number;
  zoom: number;
  pitch?: number;
  bearing?: number;
  key: number;
} | null;

type Store = {
  city: string;
  setCity: (c: string) => void;
  pins: Pin[];
  setPins: (p: Pin[]) => void;
  hoverId: string | null;
  setHoverId: (id: string | null) => void;
  route: Route;
  setRoute: (r: Route) => void;
  focus: Focus;
  flyTo: (f: Omit<NonNullable<Focus>, "key">) => void;
  toast: string | null;
  say: (msg: string) => void;
  mapOpen: boolean;
  setMapOpen: (b: boolean) => void;
  saved: Set<string>;
  toggleSaved: (id: string) => void;
};

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [city, setCityState] = useState("Berlin");
  const [pins, setPins] = useState<Pin[]>([]);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [route, setRoute] = useState<Route>(null);
  const [focus, setFocus] = useState<Focus>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const timer = useRef<number | undefined>(undefined);
  const key = useRef(0);

  // remember saved spots in this browser only
  useEffect(() => {
    try {
      const raw =
        localStorage.getItem("wander:saved") ??
        localStorage.getItem("rove:saved");
      if (raw) setSaved(new Set(JSON.parse(raw)));
    } catch {}
  }, []);

  const say = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const flyTo = useCallback(
    (f: Omit<NonNullable<Focus>, "key">) =>
      setFocus({ ...f, key: ++key.current }),
    [],
  );
  const setCity = useCallback((c: string) => setCityState(c), []);

  const toggleSaved = useCallback(
    (id: string) =>
      setSaved((s) => {
        const n = new Set(s);
        if (n.has(id)) n.delete(id);
        else {
          n.add(id);
          say("Saved to your trip");
        }
        try {
          localStorage.setItem("wander:saved", JSON.stringify([...n]));
        } catch {}
        return n;
      }),
    [say],
  );

  const value = useMemo(
    () => ({
      city,
      setCity,
      pins,
      setPins,
      hoverId,
      setHoverId,
      route,
      setRoute,
      focus,
      flyTo,
      toast,
      say,
      mapOpen,
      setMapOpen,
      saved,
      toggleSaved,
    }),
    [
      city,
      setCity,
      pins,
      hoverId,
      route,
      focus,
      flyTo,
      toast,
      say,
      mapOpen,
      saved,
      toggleSaved,
    ],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  return s;
};

/** Pages call this to show their pins on the shared map. */
export function useMapPins(pins: Pin[]) {
  const { setPins } = useStore();
  const sig = pins.map((p) => p.id).join("|");
  const ref = useRef(pins);
  ref.current = pins;
  useEffect(() => {
    setPins(ref.current);
  }, [sig, setPins]);
}

/** Today's date, only on the client (avoids server/client mismatches). */
export function useToday() {
  const [d, setD] = useState<Date | null>(null);
  useEffect(() => setD(new Date()), []);
  return d;
}

/* ---------- URL selection: ?place=, ?event= (instant, no router round-trip) ---------- */

export function openParam(key: "place" | "event" | "deal", id: string) {
  const url = new URL(window.location.href);
  ["place", "event", "deal"].forEach((k) => url.searchParams.delete(k));
  url.searchParams.set(key, id);
  window.history.pushState(null, "", url.pathname + url.search);
}

export function closeParams() {
  const url = new URL(window.location.href);
  ["place", "event", "deal"].forEach((k) => url.searchParams.delete(k));
  const qs = url.searchParams.toString();
  window.history.pushState(null, "", url.pathname + (qs ? `?${qs}` : ""));
}
