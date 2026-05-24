// Maps manifest enums to static asset paths in /public.
// If a texture file is missing, the components fall back to flat tinted material.
import type { SkyPreset, Surface } from "./manifest";

export const SKY_TEXTURE: Record<SkyPreset, string> = {
  void_violet: "/textures/sky_void_violet.jpg",
  abyss_teal: "/textures/sky_abyss_teal.jpg",
  ember_rust: "/textures/sky_ember_rust.jpg",
  bone_grey: "/textures/sky_bone_grey.jpg",
};

export const PLANET_TEXTURE: Record<Surface, string> = {
  cracked: "/textures/planet_cracked.jpg",
  organic: "/textures/planet_organic.jpg",
  ruin: "/textures/planet_ruin.jpg",
  dune: "/textures/planet_dune.jpg",
};

export const BRAND = {
  logo: "/brand/logo.png",
  hero: "/brand/hero.jpg",
};
