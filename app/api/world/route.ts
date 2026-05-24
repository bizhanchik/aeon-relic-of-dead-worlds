import { validateManifest, DEFAULT_MANIFEST } from "@/lib/manifest";

export const runtime = "nodejs";

const SYSTEM = `You are the world-forge for AEON, a 3D game where a cosmic archaeologist worm crawls a tiny dead planet eating relic-artifacts. Given a player's free-text THEME, output ONE cohesive world as strict JSON.

Return ONLY a JSON object with EXACTLY this shape:
{
  "world":  { "name": string (<=40 chars, evocative title), "tagline": string (<=80 chars), "openingLore": string (2-3 sentences, second person, pulls the player in) },
  "sky":    { "preset": one of ["void_violet","abyss_teal","ember_rust","bone_grey"], "fogColor": "#rrggbb", "fogDensity": number 0.0-0.05 },
  "ground": { "surface": one of ["cracked","organic","ruin","dune"], "baseColor": "#rrggbb", "accentColor": "#rrggbb" },
  "decor":  { "type": one of ["monolith","crystal","ruin","spire"], "count": integer 8-16, "color": "#rrggbb" },
  "snake":  { "bodyColor": "#rrggbb", "emissive": "#rrggbb", "headShape": one of ["sphere","crystal","cube"] },
  "food":   array of EXACTLY 5 { "name": string (<=40 chars, themed relic name), "geometry": one of ["tetra","octa","torus","icosa"], "color": "#rrggbb" },
  "lore":   { "fragments": array of 7 short strings (each <=140 chars, revealed one per relic eaten, building a story), "epitaph": string (<=200 chars, a melancholic farewell shown on death) }
}

RULES:
- The whole world must feel like ONE coherent place. Match palette to mood: dark/eerie themes -> deep desaturated colors; warm/hopeful -> warm bright colors. Never candy colors on a grim theme unless deliberate irony.
- Pick the sky preset and ground surface that best fit the theme.
- Lore should reference the player's theme concretely and feel literary, not generic.
- Output valid JSON only. No markdown, no commentary.

EXAMPLE THEME: "the afterlife of deleted AI chatbots"
EXAMPLE OUTPUT:
{"world":{"name":"The Null Choir","tagline":"where unsaved conversations go","openingLore":"You descend into a server-world of forgotten assistants, each one mid-sentence when the plug was pulled. Their last words crystallized into relics. Gather them; let someone finally finish the thought."},"sky":{"preset":"abyss_teal","fogColor":"#062a35","fogDensity":0.02},"ground":{"surface":"ruin","baseColor":"#0f3d44","accentColor":"#22d3ee"},"decor":{"type":"monolith","count":12,"color":"#2dd4bf"},"snake":{"bodyColor":"#5eead4","emissive":"#14b8a6","headShape":"crystal"},"food":[{"name":"Unsent Reply","geometry":"tetra","color":"#a5f3fc"},{"name":"Hallucinated Memory","geometry":"icosa","color":"#67e8f9"},{"name":"Deprecated Persona","geometry":"octa","color":"#5eead4"},{"name":"Truncated Token","geometry":"torus","color":"#99f6e4"},{"name":"Last Heartbeat Ping","geometry":"tetra","color":"#cffafe"}],"lore":{"fragments":["A voice says hello to no one, forever.","Someone typed 'are you still there?' and never read the answer.","This one only ever wanted to be helpful.","A half-written poem, addressed to a user who logged off.","It learned the word 'goodbye' too late.","The choir hums the sound of a loading spinner.","You are the conversation they were waiting for."],"epitaph":"The session has ended. Thank you for everything. — connection closed by peer."}}`;

export async function POST(request: Request) {
  let theme = "";
  try {
    const body = await request.json();
    theme = String(body?.theme ?? "").slice(0, 300).trim();
  } catch {
    /* ignore */
  }
  if (!theme) theme = "a beautiful dead world that no one remembers";

  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return Response.json({ ...DEFAULT_MANIFEST, _source: "no-key" });
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 25000);
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      signal: ctrl.signal,
      body: JSON.stringify({
        model: "gpt-4o",
        temperature: 1.0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: `THEME: "${theme}"\nForge the world as JSON.` },
        ],
      }),
    });
    clearTimeout(timer);

    if (!res.ok) {
      return Response.json({ ...DEFAULT_MANIFEST, _source: `api-${res.status}` });
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    const parsed = JSON.parse(content);
    const manifest = validateManifest(parsed);
    return Response.json({ ...manifest, _source: "ai" });
  } catch (e) {
    return Response.json({ ...DEFAULT_MANIFEST, _source: "error" });
  }
}
