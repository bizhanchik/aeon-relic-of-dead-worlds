"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { WorldManifest } from "@/lib/manifest";

export default function Hud({
  manifest,
  score,
  lore,
  onQuit,
  setTurn,
}: {
  manifest: WorldManifest;
  score: number;
  lore: { text: string; key: number } | null;
  onQuit: () => void;
  setTurn: (n: number) => void;
}) {
  const toastRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLParagraphElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<{ text: string; key: number } | null>(null);

  useEffect(() => {
    if (!lore) return;
    setShown(lore);
    const ctx = gsap.context(() => {
      gsap.fromTo(
        toastRef.current,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: "power3.out" }
      );
      gsap.to(toastRef.current, { opacity: 0, y: -10, duration: 0.6, delay: 3.4, ease: "power2.in" });
      // brief screen flash on each relic collected
      gsap.fromTo(
        flashRef.current,
        { opacity: 0.5 },
        { opacity: 0, duration: 0.7, ease: "power2.out" }
      );
    });
    return () => ctx.revert();
  }, [lore]);

  // pop the score on change
  useEffect(() => {
    if (score === 0 || !scoreRef.current) return;
    gsap.fromTo(
      scoreRef.current,
      { scale: 1.5 },
      { scale: 1, duration: 0.45, ease: "back.out(3)" }
    );
  }, [score]);

  const hold = (n: number) => (e: React.PointerEvent) => {
    e.preventDefault();
    setTurn(n);
  };
  const release = (e: React.PointerEvent) => {
    e.preventDefault();
    setTurn(0);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* relic-collected flash */}
      <div
        ref={flashRef}
        className="absolute inset-0 opacity-0"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 50%, rgba(34,211,238,0.18), transparent 70%)",
        }}
      />
      {/* top bar */}
      <div className="flex items-start justify-between p-5 md:p-7">
        <div>
          <p className="font-display text-lg font-semibold leading-tight text-white aeon-glow">
            {manifest.world.name}
          </p>
          <p className="font-mono text-[11px] text-aeon-cyan/70">{manifest.world.tagline}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p ref={scoreRef} className="font-display text-3xl font-semibold leading-none text-aeon-cyan aeon-glow">
              {score}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-aeon-dim">relics</p>
          </div>
          <button
            onClick={onQuit}
            className="pointer-events-auto rounded-full border border-white/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-foreground/55 transition-colors hover:border-white/40 hover:text-white"
          >
            quit
          </button>
        </div>
      </div>

      {/* lore toast */}
      {shown && (
        <div className="absolute bottom-28 left-1/2 w-[min(90vw,640px)] -translate-x-1/2 md:bottom-20">
          <div
            ref={toastRef}
            className="rounded-2xl border border-aeon-violet/25 bg-black/55 px-6 py-4 text-center font-mono text-sm leading-relaxed text-foreground/90 backdrop-blur-md"
          >
            {shown.text}
          </div>
        </div>
      )}

      {/* mobile steering */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-between px-6 md:hidden">
        <button
          onPointerDown={hold(-1)}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          className="pointer-events-auto flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-black/40 text-2xl text-white backdrop-blur-md active:bg-aeon-violet/30"
          aria-label="steer left"
        >
          &larr;
        </button>
        <button
          onPointerDown={hold(1)}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          className="pointer-events-auto flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-black/40 text-2xl text-white backdrop-blur-md active:bg-aeon-cyan/30"
          aria-label="steer right"
        >
          &rarr;
        </button>
      </div>
    </div>
  );
}
