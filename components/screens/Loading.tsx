"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { WorldManifest } from "@/lib/manifest";

const PHASES = [
  "scanning the dark for a corpse-world",
  "exhuming a name from the static",
  "seeding ruins across the crust",
  "waking the last archivist",
];

export default function Loading({
  theme,
  manifest,
  onEnter,
}: {
  theme: string;
  manifest: WorldManifest | null;
  onEnter: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [typed, setTyped] = useState("");

  // cycle forging phrases while waiting
  useEffect(() => {
    if (manifest) return;
    const id = setInterval(() => setPhaseIdx((i) => (i + 1) % PHASES.length), 1400);
    return () => clearInterval(id);
  }, [manifest]);

  // typewriter for opening lore once manifest is ready
  useEffect(() => {
    if (!manifest) return;
    const full = manifest.world.openingLore;
    let i = 0;
    setTyped("");
    const id = setInterval(() => {
      i += 2;
      setTyped(full.slice(0, i));
      if (i >= full.length) clearInterval(id);
    }, 18);
    return () => clearInterval(id);
  }, [manifest]);

  useEffect(() => {
    if (!manifest || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".world-card",
        { opacity: 0, scale: 0.92, y: 18 },
        { opacity: 1, scale: 1, y: 0, duration: 0.9, ease: "power3.out" }
      );
    }, root);
    return () => ctx.revert();
  }, [manifest]);

  return (
    <div
      ref={root}
      className="aeon-grain relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-6"
    >
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_40%,#160e30,#05030c_72%)]" />

      {!manifest ? (
        <div className="flex flex-col items-center gap-8 text-center">
          <div className="relative h-24 w-24">
            <div className="aeon-ring absolute inset-0 rounded-full border-2 border-aeon-cyan/30 border-t-aeon-cyan" />
            <div className="absolute inset-3 rounded-full border border-aeon-violet/40" />
          </div>
          <div>
            <p className="font-mono text-sm text-aeon-cyan caret">{PHASES[phaseIdx]}</p>
            <p className="mt-3 max-w-md font-display text-xl text-white/85">&ldquo;{theme}&rdquo;</p>
          </div>
        </div>
      ) : (
        <div className="world-card w-full max-w-2xl text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.5em] text-aeon-dim">
            world forged
          </p>
          <h2 className="aeon-glow mt-5 font-display text-5xl font-semibold tracking-tight text-white md:text-6xl">
            {manifest.world.name}
          </h2>
          <p className="mt-3 font-mono text-sm text-aeon-cyan/80">{manifest.world.tagline}</p>
          <p className="mx-auto mt-8 min-h-[5.5rem] max-w-xl text-base leading-relaxed text-foreground/75">
            {typed}
          </p>
          <button
            onClick={onEnter}
            className="group mt-9 inline-flex items-center gap-3 rounded-full bg-white px-9 py-4 font-display text-sm font-semibold uppercase tracking-[0.2em] text-black transition-transform duration-300 hover:scale-[1.04] hover:shadow-[0_0_40px_rgba(34,211,238,0.5)]"
          >
            Enter the world
            <span className="transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
          </button>
        </div>
      )}
    </div>
  );
}
