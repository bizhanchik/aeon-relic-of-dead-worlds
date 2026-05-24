"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Landing from "@/components/screens/Landing";
import Loading from "@/components/screens/Loading";
import GameOver from "@/components/screens/GameOver";
import Hud from "@/components/Hud";
import { DEFAULT_MANIFEST, type WorldManifest } from "@/lib/manifest";

const Game = dynamic(() => import("@/components/Game"), { ssr: false });

type Phase = "landing" | "loading" | "playing" | "dead";

export default function Home() {
  const [phase, setPhase] = useState<Phase>("landing");
  const [theme, setTheme] = useState("");
  const [manifest, setManifest] = useState<WorldManifest | null>(null);
  const [score, setScore] = useState(0);
  const [lore, setLore] = useState<{ text: string; key: number } | null>(null);
  const [runId, setRunId] = useState(0);
  const turnRef = useRef(0);

  const start = useCallback(async (t: string) => {
    setTheme(t);
    setManifest(null);
    setPhase("loading");
    try {
      const res = await fetch("/api/world", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: t }),
      });
      const data = await res.json();
      setManifest(data as WorldManifest);
    } catch {
      setManifest(DEFAULT_MANIFEST);
    }
  }, []);

  const enterWorld = useCallback(() => {
    setScore(0);
    setLore(null);
    setRunId((r) => r + 1);
    setPhase("playing");
  }, []);

  const onEat = useCallback(
    (index: number, s: number) => {
      setScore(s);
      const frags = manifest?.lore.fragments ?? [];
      if (frags.length) {
        setLore({ text: frags[(s - 1) % frags.length], key: s });
      }
    },
    [manifest]
  );

  const onDie = useCallback((s: number) => {
    setScore(s);
    setPhase("dead");
  }, []);

  const replay = useCallback(() => {
    setScore(0);
    setLore(null);
    setRunId((r) => r + 1);
    setPhase("playing");
  }, []);

  const newWorld = useCallback(() => {
    setPhase("landing");
    setManifest(null);
    setScore(0);
    setLore(null);
    turnRef.current = 0;
  }, []);

  const activeManifest = manifest ?? DEFAULT_MANIFEST;
  const showGame = phase === "playing" || phase === "dead";

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-background">
      {showGame && (
        <div className="absolute inset-0">
          <Game
            manifest={activeManifest}
            runId={runId}
            turnRef={turnRef}
            onEat={onEat}
            onDie={onDie}
          />
        </div>
      )}

      {phase === "playing" && (
        <Hud
          manifest={activeManifest}
          score={score}
          lore={lore}
          onQuit={newWorld}
          setTurn={(n) => (turnRef.current = n)}
        />
      )}

      {phase === "dead" && (
        <GameOver
          manifest={activeManifest}
          score={score}
          onReplay={replay}
          onNewWorld={newWorld}
        />
      )}

      {phase === "landing" && <Landing onStart={start} />}

      {phase === "loading" && (
        <Loading theme={theme} manifest={manifest} onEnter={enterWorld} />
      )}
    </main>
  );
}
