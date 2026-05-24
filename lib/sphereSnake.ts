// Pure game engine: a snake crawling the surface of a sphere.
// Tangent-vector math only — no quaternions / geodesic meshes.
// The R3F layer reads state from here each frame and updates instanced meshes.
import { Vector3 } from "three";

export interface EngineOpts {
  radius?: number;
  speed?: number;
  turnSpeed?: number;
  startSegments?: number;
}

const TMP_N = new Vector3();

export class SnakeEngine {
  R: number;
  speed: number;
  turnSpeed: number;

  head = new Vector3();
  dir = new Vector3();
  /** Breadcrumb history of head positions (newest at end), each on radius R. */
  trail: Vector3[] = [];
  /** Number of visible body segments (excludes head). Grows on eat. */
  segments: number;
  /** Frames of trail between consecutive body segments. */
  readonly gap = 5;

  food = new Vector3();
  foodIndex = 0; // which manifest.food entry the current pellet is

  alive = true;
  score = 0;
  turnInput = 0; // -1 left, 0, +1 right
  age = 0; // seconds since reset; collision is disabled during a short spawn grace

  readonly bodyR = 0.42;
  readonly eatR = 1.15;

  constructor(opts: EngineOpts = {}) {
    this.R = opts.radius ?? 9;
    this.speed = opts.speed ?? 3.6;
    this.turnSpeed = opts.turnSpeed ?? 2.6;
    this.segments = opts.startSegments ?? 6;
    this.reset();
  }

  reset() {
    this.head.set(0, this.R, 0);
    // Start heading along +x, tangent to the north pole.
    this.dir.set(1, 0, 0);
    this.projectTangent();

    // Seed the trail spread out BEHIND the head along -dir, so the tail
    // renders correctly from frame 1 and segments aren't stacked on the head
    // (which would trigger an instant self-collision).
    const need = (this.segments + 2) * this.gap + 4;
    const stepDist = this.speed / 60;
    const p = this.head.clone();
    const d = this.dir.clone();
    const back: Vector3[] = [];
    for (let i = 0; i < need; i++) {
      back.push(p.clone());
      p.addScaledVector(d, -stepDist).setLength(this.R);
      const nrm = p.clone().normalize();
      d.addScaledVector(nrm, -d.dot(nrm)).normalize();
    }
    this.trail = back.reverse(); // oldest first, head (newest) at the end

    this.alive = true;
    this.score = 0;
    this.turnInput = 0;
    this.age = 0;
    this.spawnFood();
  }

  private projectTangent() {
    TMP_N.copy(this.head).normalize();
    this.dir.addScaledVector(TMP_N, -this.dir.dot(TMP_N));
    if (this.dir.lengthSq() < 1e-6) this.dir.set(TMP_N.z, TMP_N.x, TMP_N.y); // degenerate guard
    this.dir.normalize();
  }

  setTurn(input: number) {
    this.turnInput = Math.max(-1, Math.min(1, input));
  }

  /** Spawn the next relic AHEAD of the head, within the camera's view, so the
   *  player naturally crawls toward it instead of hunting blind. */
  spawnFood() {
    const nrm = this.head.clone().normalize();
    const side = new Vector3().crossVectors(nrm, this.dir).normalize();
    const forward = 0.4 + Math.random() * 0.4; // ~0.4-0.8 rad arc ahead
    const lateral = (Math.random() - 0.5) * 0.9; // +-0.45 rad left/right
    const v = this.head
      .clone()
      .applyAxisAngle(side, forward) // move forward along the heading great circle
      .applyAxisAngle(nrm, lateral) // swing left/right so it isn't dead-ahead
      .setLength(this.R);
    this.food.copy(v);
  }

  /** Advance one tick. Returns an event flag for the render/UI layer. */
  update(dt: number, foodCount: number): "none" | "eat" | "die" {
    if (!this.alive) return "none";
    const step = Math.min(dt, 0.05); // clamp to avoid tunneling on lag spikes
    this.age += step;

    // turn within the tangent plane
    if (this.turnInput !== 0) {
      TMP_N.copy(this.head).normalize();
      this.dir.applyAxisAngle(TMP_N, this.turnInput * this.turnSpeed * step);
    }

    // move + clamp to sphere + re-project tangent
    this.head.addScaledVector(this.dir, this.speed * step);
    this.head.setLength(this.R);
    this.projectTangent();

    // record trail
    this.trail.push(this.head.clone());
    const maxTrail = (this.segments + 2) * this.gap + 4;
    while (this.trail.length > maxTrail) this.trail.shift();

    // eat
    if (this.head.distanceTo(this.food) < this.eatR) {
      this.score += 1;
      this.segments += 1;
      this.foodIndex = (this.foodIndex + 1) % Math.max(1, foodCount);
      this.spawnFood();
      // pad trail so the new segment has history to follow
      for (let i = 0; i < this.gap; i++) this.trail.unshift(this.trail[0].clone());
      return "eat";
    }

    // self-collision: skip the segments closest to the head, and ignore a
    // short spawn grace so a fresh tail can never kill you instantly.
    if (this.age > 0.6) {
      const positions = this.bodyPositions();
      for (let i = 5; i < positions.length; i++) {
        if (this.head.distanceTo(positions[i]) < this.bodyR * 1.5) {
          this.alive = false;
          return "die";
        }
      }
    }
    return "none";
  }

  /** World positions of body segments, nearest-to-head first. */
  bodyPositions(): Vector3[] {
    const out: Vector3[] = [];
    const last = this.trail.length - 1;
    for (let i = 1; i <= this.segments; i++) {
      const idx = last - i * this.gap;
      out.push(this.trail[idx >= 0 ? idx : 0]);
    }
    return out;
  }

  /** Surface normal at the head (for camera up + orientation). */
  headNormal(): Vector3 {
    return this.head.clone().normalize();
  }
}
