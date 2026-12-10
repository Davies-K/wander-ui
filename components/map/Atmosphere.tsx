"use client";

import type { Kind, Phase } from "@/lib/weather";

/**
 * Weather & light effects drawn over the map tiles but under the pins (MapCanvas portals this
 * in right after the GL canvas). Every layer is always mounted and only fades its opacity, so
 * switching weather or time of day cross-fades instead of popping.
 */
export default function Atmosphere({ kind, phase }: { kind: Kind | null; phase: Phase }) {
  const night = phase === "night";
  const clouds = kind === "cloudy" || kind === "rain" || kind === "storm" || kind === "drizzle" || kind === "snow" ? 1 : kind === "partly" ? 0.5 : 0;
  const tint =
    kind === "storm" ? "rgba(30,36,52,0.32)"
    : kind === "rain" || kind === "drizzle" ? "rgba(70,82,104,0.16)"
    : kind === "cloudy" ? "rgba(120,126,138,0.14)"
    : kind === "snow" ? "rgba(235,240,248,0.16)"
    : "rgba(0,0,0,0)";
  const fogC = night ? "52,60,82" : "232,234,238";
  const fade = "transition-opacity duration-1000 ease-out";

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* overall sky tint for overcast / rain / storm / snow */}
      <div className="absolute inset-0 transition-[background-color] duration-1000" style={{ backgroundColor: tint }} />

      {/* drifting cloud shadows */}
      <div className={`absolute inset-0 ${fade}`} style={{ opacity: clouds * (night ? 0.55 : 1) }}>
        <div className="cloud-drift absolute -inset-[30%]" />
        <div className="cloud-drift cloud-drift-2 absolute -inset-[30%]" />
      </div>

      {/* fog: thick towards the horizon, thinner near the camera */}
      <div
        className={`absolute inset-0 ${fade}`}
        style={{
          opacity: kind === "fog" ? 1 : 0,
          background: `linear-gradient(to bottom, rgba(${fogC},0.92) 0%, rgba(${fogC},0.6) 35%, rgba(${fogC},0.32) 70%, rgba(${fogC},0.22) 100%)`,
        }}
      />

      {/* night: a soft vignette, plus a warm city glow near the horizon */}
      <div
        className={`absolute inset-0 ${fade}`}
        style={{
          opacity: night ? 1 : 0,
          background:
            "radial-gradient(130% 90% at 50% 45%, transparent 55%, rgba(4,6,18,0.45) 100%), linear-gradient(to bottom, rgba(255,170,90,0.08), transparent 30%)",
        }}
      />
      {/* dusk/dawn: low warm light */}
      <div
        className={`absolute inset-0 ${fade}`}
        style={{
          opacity: phase === "dusk" || phase === "dawn" ? 1 : 0,
          background: `linear-gradient(to bottom, ${phase === "dawn" ? "rgba(255,200,170,0.16)" : "rgba(255,150,100,0.14)"}, transparent 40%)`,
        }}
      />

      {/* storm: irregular lightning flashes */}
      {kind === "storm" && <div className="lightning absolute inset-0 bg-white" />}
    </div>
  );
}
