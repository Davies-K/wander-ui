"use client";

import { useEffect, useState } from "react";

// Open-Meteo: free, no API key, called straight from the browser.
export type Weather = {
  temp: number;
  code: number;
  isDay: boolean;
  /** time of day in the city: night → dawn → day → dusk → night, from today's sunrise/sunset */
  phase: Phase;
  daily: { date: string; code: number; max: number; min: number }[];
};

const cache = new Map<string, Promise<Weather | null>>();

export function fetchWeather(lat: number, lng: number) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  if (!cache.has(key)) {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
      `&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=16`;
    cache.set(
      key,
      fetch(url)
        .then((r) => r.json())
        .then((j) => ({
          temp: Math.round(j.current.temperature_2m),
          code: j.current.weather_code,
          isDay: j.current.is_day === 1,
          phase: phaseAt(j.current.time, j.daily.sunrise[0], j.daily.sunset[0], j.current.is_day === 1),
          daily: j.daily.time.map((t: string, i: number) => ({
            date: t,
            code: j.daily.weather_code[i],
            max: Math.round(j.daily.temperature_2m_max[i]),
            min: Math.round(j.daily.temperature_2m_min[i]),
          })),
        }))
        .catch(() => null),
    );
  }
  return cache.get(key)!;
}

export type Phase = "dawn" | "day" | "dusk" | "night";

/** Open-Meteo gives local ISO times ("2026-12-08T15:42"); compare minutes since midnight. */
function phaseAt(now: string, rise: string, set: string, isDay: boolean): Phase {
  const min = (t?: string) => {
    const m = t?.match(/T(\d\d):(\d\d)/);
    return m ? +m[1] * 60 + +m[2] : NaN;
  };
  const n = min(now), r = min(rise), s = min(set);
  if ([n, r, s].some(Number.isNaN)) return isDay ? "day" : "night";
  if (n < r - 30 || n > s + 30) return "night";
  if (n < r + 45) return "dawn";
  if (n > s - 45) return "dusk";
  return "day";
}

export function useWeather(lat: number, lng: number) {
  const [w, setW] = useState<Weather | null>(null);
  useEffect(() => {
    let live = true;
    fetchWeather(lat, lng).then((x) => live && setW(x));
    return () => {
      live = false;
    };
  }, [lat, lng]);
  return w;
}

export type Kind = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "storm";

export function kindOf(code: number): Kind {
  if (code === 0) return "clear";
  if (code <= 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  return "storm";
}

/** A representative WMO code per kind (used when the demo overrides the live weather). */
export const codeOf: Record<Kind, number> = { clear: 0, partly: 2, cloudy: 3, fog: 45, drizzle: 53, rain: 63, snow: 73, storm: 95 };

export const label: Record<Kind, string> = {
  clear: "Clear",
  partly: "Partly cloudy",
  cloudy: "Cloudy",
  fog: "Foggy",
  drizzle: "Drizzle",
  rain: "Rain",
  snow: "Snow",
  storm: "Thunderstorm",
};

export function precipOf(code: number): "rain" | "snow" | null {
  const k = kindOf(code);
  if (k === "snow") return "snow";
  if (k === "rain" || k === "drizzle" || k === "storm") return "rain";
  return null;
}

export function WeatherIcon({ code, isDay = true, size = 16 }: { code: number; isDay?: boolean; size?: number }) {
  const k = kindOf(code);
  const s = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const cloud = <path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.2 11.2 3.5 3.5 0 0 0 7 18Z" />;
  if (k === "clear")
    return isDay ? (
      <svg {...s}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
    ) : (
      <svg {...s}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>
    );
  if (k === "partly")
    return <svg {...s}><path d="M8 4.5a4 4 0 0 1 6.6 2.1" /><path d="M8 20h9a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8 13.5 3.25 3.25 0 0 0 8 20Z" /></svg>;
  if (k === "cloudy") return <svg {...s}>{cloud}</svg>;
  if (k === "fog") return <svg {...s}><path d="M4 9h16M3 13h18M5 17h14" /></svg>;
  if (k === "snow")
    return <svg {...s}><path d="M7 14h10a3.5 3.5 0 0 0 .5-6.96A5.5 5.5 0 0 0 6.6 8 3 3 0 0 0 7 14Z" /><path d="M8 18h.01M12 20h.01M16 18h.01M10 22h.01M14 22h.01" strokeWidth="2.6" /></svg>;
  if (k === "storm")
    return <svg {...s}><path d="M7 14h10a3.5 3.5 0 0 0 .5-6.96A5.5 5.5 0 0 0 6.6 8 3 3 0 0 0 7 14Z" /><path d="m12 15-2 4h4l-2 4" /></svg>;
  return <svg {...s}><path d="M7 14h10a3.5 3.5 0 0 0 .5-6.96A5.5 5.5 0 0 0 6.6 8 3 3 0 0 0 7 14Z" /><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" /></svg>;
}
