// WorldManifest: the AI-generated config that re-skins the entire scene.
// One per playthrough. The LLM composes a coherent world by choosing from fixed
// enums (which map to assets) plus free-form colors and narrative text.

export const SKY_PRESETS = ["void_violet", "abyss_teal", "ember_rust", "bone_grey"] as const;
export const SURFACES = ["cracked", "organic", "ruin", "dune"] as const;
export const DECOR_TYPES = ["monolith", "crystal", "ruin", "spire"] as const;
export const HEAD_SHAPES = ["sphere", "crystal", "cube"] as const;
export const FOOD_GEOMETRIES = ["tetra", "octa", "torus", "icosa"] as const;

export type SkyPreset = (typeof SKY_PRESETS)[number];
export type Surface = (typeof SURFACES)[number];
export type DecorType = (typeof DECOR_TYPES)[number];
export type HeadShape = (typeof HEAD_SHAPES)[number];
export type FoodGeometry = (typeof FOOD_GEOMETRIES)[number];

export interface FoodDef {
  name: string;
  geometry: FoodGeometry;
  color: string;
}

export interface WorldManifest {
  world: { name: string; tagline: string; openingLore: string };
  sky: { preset: SkyPreset; fogColor: string; fogDensity: number };
  ground: { surface: Surface; baseColor: string; accentColor: string };
  decor: { type: DecorType; count: number; color: string };
  snake: { bodyColor: string; emissive: string; headShape: HeadShape };
  food: FoodDef[];
  lore: { fragments: string[]; epitaph: string };
}

const HEX = /^#[0-9a-fA-F]{6}$/;

function pick<T extends readonly string[]>(arr: T, v: unknown, dflt: T[number]): T[number] {
  return typeof v === "string" && (arr as readonly string[]).includes(v) ? (v as T[number]) : dflt;
}
function hex(v: unknown, dflt: string): string {
  return typeof v === "string" && HEX.test(v) ? v : dflt;
}
function clampNum(v: unknown, lo: number, hi: number, dflt: number): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt;
}
function str(v: unknown, dflt: string, max = 400): string {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, max) : dflt;
}

// The fallback world — used if the API fails or returns garbage, so the game
// is NEVER broken. Tuned to the AEON brand (deep-space relic tone).
export const DEFAULT_MANIFEST: WorldManifest = {
  world: {
    name: "AEON-0",
    tagline: "a world that forgot its own name",
    openingLore:
      "You wake as the last archivist-worm of a planet that died before it was named. Its memory survives only as relics buried in the crust. Devour them. Remember it back into being.",
  },
  sky: { preset: "void_violet", fogColor: "#1a0b2e", fogDensity: 0.018 },
  ground: { surface: "cracked", baseColor: "#3a2d5c", accentColor: "#8b5cf6" },
  decor: { type: "monolith", count: 12, color: "#a78bfa" },
  snake: { bodyColor: "#22d3ee", emissive: "#06b6d4", headShape: "crystal" },
  food: [
    { name: "Shard of First Light", geometry: "tetra", color: "#f0abfc" },
    { name: "Lost Syllable", geometry: "octa", color: "#67e8f9" },
    { name: "Buried Chorus", geometry: "icosa", color: "#fde68a" },
    { name: "Ring of the Forgotten", geometry: "torus", color: "#fca5a5" },
    { name: "Last Coordinate", geometry: "tetra", color: "#a5b4fc" },
  ],
  lore: {
    fragments: [
      "A name surfaces, then dissolves on your tongue.",
      "The crust hums — it remembers being walked upon.",
      "Someone once watched these stars and wished. The wish is still here.",
      "You taste an argument that was never resolved.",
      "The planet leans toward you, the way the dying lean toward warmth.",
      "There is a door in the lore. You are the key, and also the lock.",
      "Almost whole now. Almost a world again.",
    ],
    epitaph: "Here ends the archive. The worm grew long enough to meet itself, and the planet went quiet — remembered, then forgotten, then remembered once more by whoever reads this.",
  },
};

// Coerce arbitrary parsed JSON into a valid WorldManifest, filling gaps from DEFAULT.
export function validateManifest(raw: unknown): WorldManifest {
  const d = DEFAULT_MANIFEST;
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Record<string, any>;

  const foodRaw = Array.isArray(r.food) ? r.food.slice(0, 6) : [];
  const food: FoodDef[] = foodRaw
    .map((f: any, i: number): FoodDef => ({
      name: str(f?.name, d.food[i % d.food.length].name, 60),
      geometry: pick(FOOD_GEOMETRIES, f?.geometry, "tetra"),
      color: hex(f?.color, d.food[i % d.food.length].color),
    }))
    .filter(Boolean);
  const safeFood = food.length >= 3 ? food : d.food;

  const fragments = Array.isArray(r.lore?.fragments)
    ? r.lore.fragments.map((s: any) => str(s, "", 200)).filter((s: string) => s).slice(0, 8)
    : [];

  return {
    world: {
      name: str(r.world?.name, d.world.name, 40),
      tagline: str(r.world?.tagline, d.world.tagline, 80),
      openingLore: str(r.world?.openingLore, d.world.openingLore, 500),
    },
    sky: {
      preset: pick(SKY_PRESETS, r.sky?.preset, d.sky.preset),
      fogColor: hex(r.sky?.fogColor, d.sky.fogColor),
      fogDensity: clampNum(r.sky?.fogDensity, 0, 0.08, d.sky.fogDensity),
    },
    ground: {
      surface: pick(SURFACES, r.ground?.surface, d.ground.surface),
      baseColor: hex(r.ground?.baseColor, d.ground.baseColor),
      accentColor: hex(r.ground?.accentColor, d.ground.accentColor),
    },
    decor: {
      type: pick(DECOR_TYPES, r.decor?.type, d.decor.type),
      count: Math.round(clampNum(r.decor?.count, 6, 18, d.decor.count)),
      color: hex(r.decor?.color, d.decor.color),
    },
    snake: {
      bodyColor: hex(r.snake?.bodyColor, d.snake.bodyColor),
      emissive: hex(r.snake?.emissive, d.snake.emissive),
      headShape: pick(HEAD_SHAPES, r.snake?.headShape, d.snake.headShape),
    },
    food: safeFood,
    lore: {
      fragments: fragments.length >= 3 ? fragments : d.lore.fragments,
      epitaph: str(r.lore?.epitaph, d.lore.epitaph, 400),
    },
  };
}
