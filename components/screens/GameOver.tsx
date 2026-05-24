"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import type { WorldManifest } from "@/lib/manifest";

export default function GameOver({
  manifest,
  score,
  onReplay,
  onNewWorld,
}: {
  manifest: WorldManifest;
  score: number;
  onReplay: () => void;
  onNewWorld: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".go", { y: 22, opacity: 0, duration: 0.8, ease: "power3.out", stagger: 0.08 });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={root}
      className="aeon-grain absolute inset-0 z-30 flex flex-col items-center justify-center overflow-hidden bg-black/72 px-6 backdrop-blur-md"
    >
      <p className="go font-mono text-[11px] uppercase tracking-[0.5em] text-aeon-dim">
        the archive closes
      </p>
      <h2 className="go aeon-glow mt-5 text-center font-display text-5xl font-semibold tracking-tight text-white md:text-6xl">
        {manifest.world.name}
      </h2>

      <p className="go mx-auto mt-8 max-w-xl text-center font-mono text-[15px] leading-relaxed text-foreground/80">
        &ldquo;{manifest.lore.epitaph}&rdquo;
      </p>

      <div className="go mt-9 flex items-baseline gap-3 font-display">
        <span className="text-6xl font-semibold text-aeon-cyan aeon-glow">{score}</span>
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-aeon-dim">
          relics recovered
        </span>
      </div>

      <div className="go mt-10 flex flex-col gap-3 sm:flex-row">
        <button
          onClick={onReplay}
          className="rounded-full border border-white/15 bg-white/5 px-8 py-3.5 font-display text-sm font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-aeon-cyan/60 hover:bg-white/10"
        >
          Crawl again
        </button>
        <button
          onClick={onNewWorld}
          className="group flex items-center justify-center gap-3 rounded-full bg-white px-8 py-3.5 font-display text-sm font-semibold uppercase tracking-[0.2em] text-black transition-transform duration-300 hover:scale-[1.04] hover:shadow-[0_0_40px_rgba(139,92,246,0.5)]"
        >
          Forge a new world
          <span className="transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
