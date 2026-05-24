"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { SnakeEngine } from "@/lib/sphereSnake";
import { SKY_TEXTURE, PLANET_TEXTURE } from "@/lib/assets";
import type { WorldManifest, DecorType } from "@/lib/manifest";

const R = 9;

// ---- helpers ---------------------------------------------------------------

/** Load a texture, gracefully returning null on 404 (no Suspense crash). */
function useOptionalTexture(url: string) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (t) => {
        if (!alive) return;
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        setTex(t);
      },
      undefined,
      () => {} // swallow errors -> stay null -> caller falls back to flat color
    );
    return () => {
      alive = false;
    };
  }, [url]);
  return tex;
}

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- sky backdrop ----------------------------------------------------------

function Sky({ manifest }: { manifest: WorldManifest }) {
  const tex = useOptionalTexture(SKY_TEXTURE[manifest.sky.preset]);
  return (
    <>
      <mesh scale={[-1, 1, 1]}>
        <sphereGeometry args={[300, 32, 32]} />
        {/* dim color multiplies the nebula so it stays a backdrop, not a bloom source */}
        <meshBasicMaterial
          side={THREE.BackSide}
          fog={false}
          map={tex ?? undefined}
          color={tex ? "#56566a" : manifest.sky.fogColor}
        />
      </mesh>
      <Stars radius={140} depth={60} count={2600} factor={4} saturation={0} fade speed={0.6} />
    </>
  );
}

// ---- planet ----------------------------------------------------------------

function Planet({ manifest }: { manifest: WorldManifest }) {
  const tex = useOptionalTexture(PLANET_TEXTURE[manifest.ground.surface]);
  return (
    <mesh receiveShadow>
      <sphereGeometry args={[R, 96, 96]} />
      <meshStandardMaterial
        map={tex ?? undefined}
        color={manifest.ground.baseColor}
        emissive={manifest.ground.accentColor}
        emissiveIntensity={tex ? 0.06 : 0.12}
        roughness={0.92}
        metalness={0.05}
      />
    </mesh>
  );
}

// ---- decorations -----------------------------------------------------------

function decorGeometry(type: DecorType): THREE.BufferGeometry {
  switch (type) {
    case "monolith":
      return new THREE.BoxGeometry(0.55, 2.4, 0.55);
    case "crystal":
      return new THREE.OctahedronGeometry(0.95, 0);
    case "ruin":
      return new THREE.BoxGeometry(1.5, 1.1, 0.35);
    case "spire":
      return new THREE.ConeGeometry(0.55, 2.6, 6);
  }
}

function Decorations({ manifest }: { manifest: WorldManifest }) {
  const geom = useMemo(() => decorGeometry(manifest.decor.type), [manifest.decor.type]);
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = manifest.decor.count;

  useEffect(() => {
    if (!ref.current) return;
    const rng = mulberry32(1337 + count);
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion();
    for (let i = 0; i < count; i++) {
      const n = new THREE.Vector3(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1).normalize();
      q.setFromUnitVectors(up, n);
      const h = manifest.decor.type === "crystal" ? 0.95 : 1.2;
      dummy.position.copy(n.clone().multiplyScalar(R + h * 0.5));
      dummy.quaternion.copy(q);
      const s = 0.7 + rng() * 0.7;
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [count, manifest.decor.type]);

  return (
    <instancedMesh ref={ref} args={[geom, undefined, count]} castShadow>
      <meshStandardMaterial
        color={manifest.decor.color}
        emissive={manifest.decor.color}
        emissiveIntensity={0.5}
        roughness={0.4}
        metalness={0.3}
      />
    </instancedMesh>
  );
}

// ---- food ------------------------------------------------------------------

function foodGeometry(geometry: string): THREE.BufferGeometry {
  switch (geometry) {
    case "octa":
      return new THREE.OctahedronGeometry(0.8, 0);
    case "torus":
      return new THREE.TorusGeometry(0.58, 0.24, 14, 28);
    case "icosa":
      return new THREE.IcosahedronGeometry(0.78, 0);
    default:
      return new THREE.TetrahedronGeometry(0.88, 0);
  }
}

// ---- the live scene (game loop) -------------------------------------------

interface SceneProps {
  manifest: WorldManifest;
  runId: number;
  turnRef: RefObject<number>;
  onEat: (index: number, score: number) => void;
  onDie: (score: number) => void;
}

function Scene({ manifest, runId, turnRef, onEat, onDie }: SceneProps) {
  const { scene } = useThree();
  const engine = useMemo(() => new SnakeEngine({ radius: R }), []);
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const foodRef = useRef<THREE.Mesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const keys = useRef({ left: false, right: false });
  const camInit = useRef(false);
  const diedRef = useRef(false);

  // reset on new run
  useEffect(() => {
    engine.reset();
    diedRef.current = false;
    camInit.current = false;
  }, [runId, engine]);

  // fog from manifest
  useEffect(() => {
    scene.fog = new THREE.FogExp2(manifest.sky.fogColor, manifest.sky.fogDensity);
    return () => {
      scene.fog = null;
    };
  }, [scene, manifest.sky.fogColor, manifest.sky.fogDensity]);

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.current.right = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.current.right = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  const lift = engine.bodyR * 0.5;

  useFrame((state, dt) => {
    // input: keyboard OR mobile turnRef
    let turn = 0;
    if (keys.current.left) turn -= 1;
    if (keys.current.right) turn += 1;
    if (turn === 0 && turnRef.current) turn = turnRef.current;
    engine.setTurn(turn);

    const ev = engine.update(dt, manifest.food.length);
    if (ev === "eat") onEat(engine.foodIndex, engine.score);
    if (ev === "die" && !diedRef.current) {
      diedRef.current = true;
      onDie(engine.score);
    }

    // body segments
    const positions = engine.bodyPositions();
    if (bodyRef.current) {
      for (let i = 0; i < positions.length; i++) {
        dummy.position.copy(positions[i].clone().setLength(R + lift));
        const s = 0.95 - (i / Math.max(1, positions.length)) * 0.35;
        dummy.scale.set(s, s, s);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bodyRef.current.setMatrixAt(i, dummy.matrix);
      }
      bodyRef.current.count = positions.length;
      bodyRef.current.instanceMatrix.needsUpdate = true;
    }

    // head
    const n = engine.headNormal();
    if (headRef.current) {
      const hp = engine.head.clone().setLength(R + lift);
      headRef.current.position.copy(hp);
      const m = new THREE.Matrix4().lookAt(
        hp,
        hp.clone().add(engine.dir),
        n
      );
      headRef.current.quaternion.setFromRotationMatrix(m);
    }

    // food (spin + position)
    if (foodRef.current) {
      foodRef.current.position.copy(engine.food.clone().setLength(R + 0.7));
      foodRef.current.rotation.y += dt * 1.6;
      foodRef.current.rotation.x += dt * 0.8;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.12;
      foodRef.current.scale.setScalar(pulse);
    }

    // chase camera
    const cam = state.camera;
    // high, wide, over-the-shoulder vantage so the trailing body stays visible
    const desired = engine.head
      .clone()
      .setLength(R + lift)
      .addScaledVector(n, 8)
      .addScaledVector(engine.dir, -8.2);
    const look = engine.head.clone().setLength(R + lift).addScaledVector(engine.dir, -0.4);
    if (!camInit.current) {
      cam.position.copy(desired);
      cam.up.copy(n);
      camInit.current = true;
    } else {
      const k = 1 - Math.exp(-6 * Math.min(dt, 0.05));
      cam.position.lerp(desired, k);
      cam.up.lerp(n, k).normalize();
    }
    cam.lookAt(look);
  });

  const food = manifest.food[engine.foodIndex] ?? manifest.food[0];
  const foodGeom = useMemo(() => foodGeometry(food?.geometry ?? "tetra"), [food?.geometry]);

  return (
    <>
      <ambientLight intensity={0.7} />
      <hemisphereLight intensity={0.4} groundColor={manifest.ground.baseColor} />
      <directionalLight position={[20, 30, 10]} intensity={1.5} castShadow />
      <pointLight position={[0, 0, 0]} intensity={0.4} distance={40} color={manifest.ground.accentColor} />

      <Sky manifest={manifest} />
      <Planet manifest={manifest} />
      <Decorations manifest={manifest} />

      {/* body */}
      <instancedMesh ref={bodyRef} args={[undefined, undefined, 256]}>
        <sphereGeometry args={[engine.bodyR, 16, 16]} />
        <meshStandardMaterial
          color={manifest.snake.bodyColor}
          emissive={manifest.snake.emissive}
          emissiveIntensity={1.8}
          roughness={0.3}
          metalness={0.2}
          toneMapped={false}
        />
      </instancedMesh>

      {/* head */}
      <mesh ref={headRef}>
        {manifest.snake.headShape === "cube" ? (
          <boxGeometry args={[0.8, 0.8, 0.9]} />
        ) : manifest.snake.headShape === "sphere" ? (
          <sphereGeometry args={[0.5, 20, 20]} />
        ) : (
          <octahedronGeometry args={[0.6, 0]} />
        )}
        <meshStandardMaterial
          color={manifest.snake.bodyColor}
          emissive={manifest.snake.emissive}
          emissiveIntensity={2.4}
          roughness={0.2}
          metalness={0.3}
          toneMapped={false}
        />
      </mesh>

      {/* food */}
      <mesh ref={foodRef}>
        <primitive object={foodGeom} attach="geometry" />
        <meshStandardMaterial
          color={food?.color ?? "#ffffff"}
          emissive={food?.color ?? "#ffffff"}
          emissiveIntensity={1.8}
          roughness={0.2}
          metalness={0.4}
          toneMapped={false}
        />
        <pointLight color={food?.color ?? "#ffffff"} intensity={2.5} distance={9} decay={1.6} />
      </mesh>

      <EffectComposer>
        {/* high threshold => only the emissive snake/relics bloom, never the sky */}
        <Bloom intensity={0.95} luminanceThreshold={0.42} luminanceSmoothing={0.32} mipmapBlur radius={0.65} />
        <Vignette eskil={false} offset={0.2} darkness={0.9} />
      </EffectComposer>
    </>
  );
}

// ---- public component ------------------------------------------------------

export interface GameProps {
  manifest: WorldManifest;
  runId: number;
  turnRef: RefObject<number>;
  onEat: (index: number, score: number) => void;
  onDie: (score: number) => void;
}

export default function Game(props: GameProps) {
  return (
    <Canvas
      shadows
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 14, 14], fov: 60, near: 0.1, far: 600 }}
      dpr={[1, 2]}
    >
      <Scene {...props} />
    </Canvas>
  );
}
