#!/usr/bin/env bash
# Generates the AEON visual asset library via imggen, renames into public/.
set -uo pipefail
cd "$(dirname "$0")/.."
mkdir -p public/textures public/brand
LOG=scripts/gen-assets.log
: > "$LOG"

# gen <size> <quality> <format> <background> <dest> <prompt>
gen() {
  local size="$1" q="$2" fmt="$3" bg="$4" dest="$5" prompt="$6"
  echo "==> $dest" | tee -a "$LOG"
  local out
  out=$(imggen generate "$prompt" --model gpt-image-2 --size "$size" \
        --quality "$q" --format "$fmt" --background "$bg" \
        --project aeon --feature "$(basename "$dest" | sed 's/\.[^.]*$//')" --json 2>>"$LOG")
  echo "$out" >> "$LOG"
  local f
  f=$(printf '%s' "$out" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['files'][0] if d.get('success') and d.get('files') else '')" 2>>"$LOG")
  if [ -n "$f" ] && [ -f "$f" ]; then
    cp "$f" "$dest"
    echo "    saved -> $dest" | tee -a "$LOG"
  else
    echo "    FAILED $dest" | tee -a "$LOG"
  fi
}

SKY="Seamless equirectangular 360 degree deep space panorama, vast pitch-black cosmic void, no planets, no horizon line, faint scattered distant stars, drifting cosmic dust, smooth soft gradient, cinematic, ultra high detail,"
gen 1536x1024 medium jpeg opaque public/textures/sky_void_violet.jpg "$SKY deep violet and magenta nebula, dark purple shadows"
gen 1536x1024 medium jpeg opaque public/textures/sky_abyss_teal.jpg "$SKY deep teal and cyan abyssal nebula, dark blue shadows"
gen 1536x1024 medium jpeg opaque public/textures/sky_ember_rust.jpg "$SKY dying ember orange and rust red nebula, dark crimson shadows"
gen 1536x1024 medium jpeg opaque public/textures/sky_bone_grey.jpg "$SKY pale cold grey and bone white fog nebula, desaturated, eerie"

SURF="Equirectangular seamless texture map photographed straight from above, tileable horizontally, even flat lighting, no shadows of large objects, high detail, of an alien planet surface:"
gen 1536x1024 medium jpeg opaque public/textures/planet_cracked.jpg "$SURF cracked dry stone with deep fissures and weathered neutral grey rock"
gen 1536x1024 medium jpeg opaque public/textures/planet_organic.jpg "$SURF soft organic alien membrane with subtle veins and gentle bumps, pale flesh tones"
gen 1536x1024 medium jpeg opaque public/textures/planet_ruin.jpg "$SURF ancient ruined city, broken geometric carved-stone structures seen from orbit, grey beige"
gen 1536x1024 medium jpeg opaque public/textures/planet_dune.jpg "$SURF rippling wind-blown sand dunes, smooth flowing desert ripples, warm tan"

gen 1024x1024 high png transparent public/brand/logo.png "Minimal premium emblem logo for the word AEON: a single glowing thin-line serpent coiled into a perfect circle (ouroboros) around one small bright star at the center, neon cyan and violet gradient line on fully transparent background, elegant sacred geometry, crisp, centered, no text"
gen 1536x1024 high jpeg opaque public/brand/hero.jpg "Cinematic premium sci-fi hero background: a tiny ancient dead planet floating alone in vast deep black space, a faint glowing serpent of light softly coiling around it, neon violet and cyan rim lighting, immense empty negative space, moody, atmospheric, museum-of-dead-worlds mood, ultra high detail"

echo "ALL DONE" | tee -a "$LOG"
