"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BRAND } from "@/lib/assets";

const EXAMPLES = [
  "ruins of the 2007 internet",
  "the planet of dead poets",
  "a colony of forgotten lighthouse keepers",
  "where unfinished songs go to rest",
  "the afterlife of deleted video games",
];

export default function Landing({ onStart }: { onStart: (theme: string) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState("");
  const [heroOk, setHeroOk] = useState(true);

  useEffect(() => {
    const img = new Image();
    img.onerror = () => setHeroOk(false);
    img.src = BRAND.hero;
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".reveal", {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.09,
        delay: 0.1,
      });
      gsap.fromTo(
        ".ring-mark",
        { rotate: -40, opacity: 0, scale: 0.8 },
        { rotate: 0, opacity: 1, scale: 1, duration: 1.1, ease: "power2.out" }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  const submit = () => onStart(theme.trim() || EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)]);

  return (
    <div
      ref={root}
      className="aeon-grain relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-6 py-12"
    >
      {/* hero backdrop */}
      <div
        className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{
          backgroundImage: heroOk
            ? `url(${BRAND.hero})`
            : "radial-gradient(ellipse at 50% 30%, #1c1238, #05030c 70%)",
        }}
      />
      <div className="aeon-wash absolute inset-0 -z-10" />

      {/* wordmark */}
      <div className="reveal mb-10 flex flex-col items-center gap-4">
        <div className="ring-mark relative h-16 w-16">
          <div className="aeon-ring absolute inset-0 rounded-full border border-aeon-cyan/40" />
          <div className="absolute inset-2 rounded-full border border-aeon-violet/50" />
          <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-aeon-cyan shadow-[0_0_12px_4px_rgba(34,211,238,0.7)]" />
        </div>
        <span className="font-mono text-xs uppercase tracking-[0.55em] text-aeon-dim">
          A E O N
        </span>
      </div>

      {/* hero heading */}
      <h1 className="reveal aeon-glow max-w-5xl text-center font-display font-semibold leading-[1.02] tracking-tight text-white"
        style={{ fontSize: "clamp(2.6rem, 6vw, 5rem)" }}>
        Type a dead world.
        <br />
        Crawl its corpse. Remember it back.
      </h1>

      <p className="reveal mt-7 max-w-xl text-center text-base leading-relaxed text-foreground/70">
        Snake, reborn in orbit. You are an archivist-worm circling a tiny extinct planet,
        devouring its relics. Describe a world below — AI forges it, whole and unrepeatable.
      </p>

      {/* theme console */}
      <div className="reveal mt-10 w-full max-w-xl">
        <div className="flex items-center gap-3 rounded-2xl border border-white/12 bg-black/45 px-5 py-4 backdrop-blur-md focus-within:border-aeon-cyan/60 transition-colors">
          <span className="font-mono text-aeon-cyan/80 text-sm">forge&gt;</span>
          <input
            autoFocus
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            maxLength={120}
            placeholder="describe a world that died..."
            className="w-full bg-transparent font-mono text-sm text-white placeholder:text-white/30 outline-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => setTheme(ex)}
              className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-foreground/65 transition-colors hover:border-aeon-violet/50 hover:text-white"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {/* CTA */}
      <button
        onClick={submit}
        className="reveal group mt-9 flex items-center gap-3 rounded-full bg-white px-9 py-4 font-display text-sm font-semibold uppercase tracking-[0.2em] text-black transition-transform duration-300 hover:scale-[1.04] hover:shadow-[0_0_40px_rgba(34,211,238,0.5)]"
      >
        Forge the world
        <span className="transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
      </button>

      {/* how to play */}
      <div className="reveal mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 font-mono text-[11px] uppercase tracking-wider text-foreground/45">
        <span><span className="text-aeon-cyan">A / D</span> &middot; <span className="text-aeon-cyan">&larr; &rarr;</span> steer</span>
        <span className="text-white/15">|</span>
        <span>eat <span className="text-aeon-violet">relics</span> to grow</span>
        <span className="text-white/15">|</span>
        <span>never cross your own <span className="text-aeon-violet">trail</span></span>
      </div>
    </div>
  );
}
